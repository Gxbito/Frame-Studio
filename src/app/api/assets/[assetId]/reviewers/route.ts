import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function PUT(request: Request, { params }: { params: Promise<{ assetId: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Iniciá sesión para asignar reviewers." }, { status: 401 });
  const { assetId } = await params;
  const body = await request.json().catch(() => null) as { userIds?: unknown } | null;
  if (!Array.isArray(body?.userIds) || body.userIds.some((id) => typeof id !== "string" || !uuidPattern.test(id)) || new Set(body.userIds).size !== body.userIds.length) {
    return NextResponse.json({ error: "La selección de reviewers no es válida." }, { status: 400 });
  }
  const { error } = await supabase.rpc("set_asset_reviewers", { p_asset_id: assetId, p_user_ids: body.userIds });
  if (error) {
    if (error.code === "42501") return NextResponse.json({ error: "No tenés permiso o el usuario no pertenece a este Workspace." }, { status: 403 });
    if (error.code === "P0002") return NextResponse.json({ error: "No se encontró el Asset." }, { status: 404 });
    return NextResponse.json({ error: "No se pudieron guardar los reviewers." }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
