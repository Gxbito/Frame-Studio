import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request, { params }: { params: Promise<{ annotationId: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Iniciá sesión para continuar." }, { status: 401 });
  const { annotationId } = await params;
  const body = await request.json().catch(() => null) as { body?: string } | null;
  if (!body?.body?.trim()) return NextResponse.json({ error: "Escribí un comentario." }, { status: 400 });
  const { data, error } = await supabase.rpc("add_annotation_comment", { p_annotation_id: annotationId, p_body: body.body });
  if (error) return NextResponse.json({ error: getFeedbackError(error.code) }, { status: error.code === "42501" ? 403 : 400 });
  return NextResponse.json({ id: data }, { status: 201 });
}

function getFeedbackError(code: string) {
  if (code === "42501") return "No tenés permiso para responder a esta anotación.";
  if (code === "55000") return "Solo se puede responder feedback de la versión actual de un Asset en revisión.";
  return "No se pudo guardar la respuesta. Revisá el comentario e intentá nuevamente.";
}
