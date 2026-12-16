import { NextResponse } from "next/server";

import { getValidatedImageMetadata } from "@/features/assets/lib/image-metadata";
import { MAX_ASSET_FILE_SIZE, validateAssetFile } from "@/features/assets/lib/file-validation";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

function responseError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

function safeFileName(fileName: string) {
  const normalized = fileName.normalize("NFKC").replace(/[\\/\u0000-\u001f\u007f]/g, "_").trim();
  return normalized.slice(-160) || "asset";
}

export async function POST(request: Request, { params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  const supabase = await createClient();
  const { data: authData, error: authError } = await supabase.auth.getUser();

  if (authError || !authData.user) return responseError("Iniciá sesión para subir un Asset.", 401);

  const { data: project, error: projectError } = await supabase
    .from("projects")
    .select("id,workspace_id,status")
    .eq("id", projectId)
    .maybeSingle();

  if (projectError) return responseError("No se pudo verificar el Project.", 500);
  if (!project) return responseError("No se encontró el Project o no tenés acceso.", 404);
  if (project.status !== "active") return responseError("Solo se pueden agregar Assets a Projects activos.", 409);

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return responseError("El formulario de subida no es válido.", 400);
  }

  const file = formData.get("file");
  const name = formData.get("name");
  const category = formData.get("category");
  const description = formData.get("description");

  if (!(file instanceof File)) return responseError("Seleccioná un archivo de imagen.", 400);
  const fileIssue = validateAssetFile(file);
  if (fileIssue === "empty") return responseError("Seleccioná un archivo de imagen.", 400);
  if (fileIssue === "too_large") return responseError(`La imagen no puede superar los ${MAX_ASSET_FILE_SIZE / (1024 * 1024)} MB.`, 413);
  if (fileIssue === "unsupported_type") return responseError("Usá una imagen JPEG, PNG, WebP o AVIF.", 415);
  if (typeof name !== "string" || !name.trim() || name.trim().length > 160) {
    return responseError("El nombre del Asset es obligatorio y debe tener hasta 160 caracteres.", 400);
  }
  if (typeof category !== "string" || typeof description !== "string") {
    return responseError("Los datos del Asset no son válidos.", 400);
  }
  if (category.length > 80 || description.length > 2000) {
    return responseError("La categoría admite hasta 80 caracteres y la descripción hasta 2000.", 400);
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  let imageMetadata: { mimeType: string; width: number; height: number };
  try {
    imageMetadata = await getValidatedImageMetadata(buffer, file.type);
  } catch (error) {
    return responseError(error instanceof Error ? error.message : "El archivo de imagen no es válido.", 415);
  }

  const assetId = crypto.randomUUID();
  const fileName = safeFileName(file.name);
  const storagePath = `workspace/${project.workspace_id}/project/${project.id}/asset/${assetId}/v1/${fileName}`;
  const { error: uploadError } = await supabase.storage
    .from("frame-assets")
    .upload(storagePath, buffer, { contentType: imageMetadata.mimeType, upsert: false });

  if (uploadError) {
    const { error: cleanupError } = await supabase.storage.from("frame-assets").remove([storagePath]);
    if (cleanupError) console.error("Failed upload cleanup failed", { projectId, assetId, cleanupError });
    return responseError(
      cleanupError
        ? "No se pudo confirmar la subida y la limpieza del archivo quedó pendiente. Contactá al administrador."
        : "No se pudo guardar la imagen. Revisá tu acceso e intentá nuevamente.",
      400,
    );
  }

  const { error: createError } = await supabase.rpc("create_asset_with_initial_version", {
    p_project_id: project.id,
    p_asset_id: assetId,
    p_name: name.trim(),
    p_description: description,
    p_category: category,
    p_file_name: fileName,
    p_storage_path: storagePath,
    p_mime_type: imageMetadata.mimeType,
    p_file_size: file.size,
    p_width: imageMetadata.width,
    p_height: imageMetadata.height,
  });

  if (createError) {
    const { error: cleanupError } = await supabase.storage.from("frame-assets").remove([storagePath]);
    if (cleanupError) console.error("Asset upload rollback failed", { projectId, assetId, cleanupError });
    return responseError(
      cleanupError
        ? "No se pudo crear el Asset y la limpieza del archivo quedó pendiente. Contactá al administrador."
        : "No se pudo registrar el Asset. El archivo temporal se eliminó; intentá nuevamente.",
      400,
    );
  }

  return NextResponse.json({ id: assetId }, { status: 201 });
}
