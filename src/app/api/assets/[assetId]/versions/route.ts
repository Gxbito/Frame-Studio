import { NextResponse } from "next/server";

import { getValidatedImageMetadata } from "@/features/assets/lib/image-metadata";
import { MAX_ASSET_FILE_SIZE, validateAssetFile } from "@/features/assets/lib/file-validation";
import { getNextVersionNumber as getNextVersionNumberFromLatest } from "@/features/assets/lib/versioning";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

function responseError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

function safeFileName(fileName: string) {
  const normalized = fileName.normalize("NFKC").replace(/[\\/\u0000-\u001f\u007f]/g, "_").trim();
  return normalized.slice(-160) || "asset";
}

async function getNextVersionNumber(supabase: Awaited<ReturnType<typeof createClient>>, assetId: string) {
  const { data, error } = await supabase
    .from("asset_versions")
    .select("version_number")
    .eq("asset_id", assetId)
    .order("version_number", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw new Error("No se pudo consultar el historial de versiones.");
  return getNextVersionNumberFromLatest(data?.version_number);
}

export async function POST(request: Request, { params }: { params: Promise<{ assetId: string }> }) {
  const { assetId } = await params;
  const supabase = await createClient();
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) return responseError("Iniciá sesión para subir una versión.", 401);

  const { data: asset, error: assetError } = await supabase
    .from("assets")
    .select("id,project_id")
    .eq("id", assetId)
    .maybeSingle();
  if (assetError) return responseError("No se pudo verificar el Asset.", 500);
  if (!asset) return responseError("No se encontró el Asset o no tenés acceso.", 404);

  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select("id,workspace_id,status")
    .eq("id", asset.project_id)
    .maybeSingle();
  if (projectError) return responseError("No se pudo verificar el Project.", 500);
  if (!project) return responseError("No se encontró el Project o no tenés acceso.", 404);
  if (project.status !== "active") return responseError("Solo se pueden subir versiones a Projects activos.", 409);

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return responseError("El formulario de subida no es válido.", 400);
  }

  const file = formData.get("file");
  const versionNote = formData.get("versionNote");
  if (!(file instanceof File)) return responseError("Seleccioná un archivo de imagen.", 400);
  const fileIssue = validateAssetFile(file);
  if (fileIssue === "empty") return responseError("Seleccioná un archivo de imagen.", 400);
  if (fileIssue === "too_large") return responseError(`La imagen no puede superar los ${MAX_ASSET_FILE_SIZE / (1024 * 1024)} MB.`, 413);
  if (fileIssue === "unsupported_type") return responseError("Usá una imagen JPEG, PNG, WebP o AVIF.", 415);
  if (typeof versionNote !== "string") return responseError("La nota de versión no es válida.", 400);

  let buffer: Buffer;
  let imageMetadata: { mimeType: string; width: number; height: number };
  try {
    buffer = Buffer.from(await file.arrayBuffer());
    imageMetadata = await getValidatedImageMetadata(buffer, file.type);
  } catch (error) {
    return responseError(error instanceof Error ? error.message : "El archivo de imagen no es válido.", 415);
  }

  let expectedVersionNumber: number;
  try {
    expectedVersionNumber = await getNextVersionNumber(supabase, assetId);
  } catch {
    return responseError("No se pudo cargar el historial de versiones.", 500);
  }

  const originalFileName = safeFileName(file.name);
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const storageFileName = `${crypto.randomUUID()}-${originalFileName}`.slice(-200);
    const storagePath = `workspace/${project.workspace_id}/project/${project.id}/asset/${assetId}/v${expectedVersionNumber}/${storageFileName}`;
    const { error: uploadError } = await supabase.storage
      .from("frame-assets")
      .upload(storagePath, buffer, { contentType: imageMetadata.mimeType, upsert: false });

    if (uploadError) {
      const { error: cleanupError } = await supabase.storage.from("frame-assets").remove([storagePath]);
      if (cleanupError) console.error("Failed version upload cleanup failed", { assetId, cleanupError });
      return responseError("No se pudo guardar la imagen. Revisá tu acceso e intentá nuevamente.", 400);
    }

    const { data: assignedVersion, error: createError } = await supabase.rpc("create_asset_version", {
      p_asset_id: assetId,
      p_expected_version_number: expectedVersionNumber,
      p_file_name: originalFileName,
      p_storage_path: storagePath,
      p_mime_type: imageMetadata.mimeType,
      p_file_size: file.size,
      p_width: imageMetadata.width,
      p_height: imageMetadata.height,
      p_version_note: versionNote,
    });

    if (!createError) {
      return NextResponse.json({ versionNumber: assignedVersion }, { status: 201 });
    }

    const { error: cleanupError } = await supabase.storage.from("frame-assets").remove([storagePath]);
    if (cleanupError) console.error("Version upload rollback failed", { assetId, cleanupError });

    if (createError.code === "40001" && attempt < 2) {
      try {
        expectedVersionNumber = await getNextVersionNumber(supabase, assetId);
      } catch {
        return responseError("La versión cambió mientras subías el archivo. Actualizá la página e intentá nuevamente.", 409);
      }
      continue;
    }

    if (createError.code === "40001") {
      return responseError("Hubo varias subidas simultáneas. Actualizá la página e intentá nuevamente.", 409);
    }
    return responseError(
      cleanupError
        ? "No se pudo registrar la versión y la limpieza del archivo quedó pendiente. Contactá al administrador."
        : "No se pudo registrar la versión. El archivo temporal se eliminó; intentá nuevamente.",
      createError.code === "42501" ? 403 : 400,
    );
  }

  return responseError("No se pudo asignar un número de versión. Actualizá la página e intentá nuevamente.", 409);
}
