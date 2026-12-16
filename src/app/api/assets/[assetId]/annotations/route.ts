import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request, { params }: { params: Promise<{ assetId: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Iniciá sesión para continuar." }, { status: 401 });
  const { assetId } = await params;
  const body = await request.json().catch(() => null) as { versionId?: string; x?: number; y?: number; body?: string } | null;
  if (!body || !body.versionId || typeof body.x !== "number" || typeof body.y !== "number" || !body.body?.trim()) {
    return NextResponse.json({ error: "Completá el comentario y seleccioná una ubicación." }, { status: 400 });
  }
  const { data, error } = await supabase.rpc("create_annotation_with_comment", {
    p_asset_id: assetId, p_version_id: body.versionId, p_x: body.x, p_y: body.y, p_body: body.body,
  });
  if (error) return NextResponse.json({ error: getFeedbackError(error.code) }, { status: error.code === "42501" ? 403 : 400 });
  return NextResponse.json({ id: data }, { status: 201 });
}

function getFeedbackError(code: string) {
  if (code === "42501") return "No tenés permiso para dejar feedback en este Asset.";
  if (code === "55000") return "Solo se puede dejar feedback en la versión actual de un Asset en revisión.";
  return "No se pudo crear la anotación. Revisá el comentario e intentá nuevamente.";
}
