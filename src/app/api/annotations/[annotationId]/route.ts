import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";

export async function PATCH(request: Request, { params }: { params: Promise<{ annotationId: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Iniciá sesión para continuar." }, { status: 401 });
  const { annotationId } = await params;
  const body = await request.json().catch(() => null) as { status?: string } | null;
  if (!body || !["open", "resolved"].includes(body.status ?? "")) return NextResponse.json({ error: "Estado de anotación inválido." }, { status: 400 });
  const { error } = await supabase.rpc("set_annotation_status", { p_annotation_id: annotationId, p_status: body.status });
  if (error) return NextResponse.json({ error: getFeedbackError(error.code) }, { status: error.code === "42501" ? 403 : 400 });
  return NextResponse.json({ ok: true });
}

function getFeedbackError(code: string) {
  if (code === "42501") return "No tenés permiso para actualizar esta anotación.";
  if (code === "55000") return "Solo se puede actualizar feedback de la versión actual de un Asset en revisión.";
  return "No se pudo actualizar la anotación. Intentá nuevamente.";
}
