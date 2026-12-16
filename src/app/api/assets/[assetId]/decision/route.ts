import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(request: Request, { params }: { params: Promise<{ assetId: string }> }) {
  const { assetId } = await params;
  if (!uuidPattern.test(assetId)) return NextResponse.json({ error: "Asset inválido." }, { status: 400 });
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Iniciá sesión para enviar tu decisión." }, { status: 401 });

  const body = await request.json().catch(() => null) as { versionId?: string; decision?: string } | null;
  if (!body || !uuidPattern.test(body.versionId ?? "") || !["approved", "changes_requested"].includes(body.decision ?? "")) {
    return NextResponse.json({ error: "La decisión o versión no es válida." }, { status: 400 });
  }

  const { error } = await supabase.rpc("submit_review_decision", {
    p_asset_id: assetId,
    p_version_id: body.versionId,
    p_decision: body.decision,
    p_note: null,
  });
  if (error) {
    const status = error.code === "42501" ? 403 : error.code === "P0002" ? 404 : 409;
    const message = error.code === "42501"
      ? "No tenés permiso para decidir sobre este Asset."
      : error.code === "P0002"
        ? "No se encontró el Asset."
        : "La decisión no se guardó. Verificá que el Project esté activo y el Asset siga en revisión con su versión actual.";
    return NextResponse.json({ error: message }, { status });
  }
  return NextResponse.json({ ok: true, status: body.decision });
}
