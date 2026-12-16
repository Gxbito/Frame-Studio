import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";

export async function POST(_request: Request, { params }: { params: Promise<{ assetId: string }> }) {
  const { assetId } = await params;
  const supabase = await createClient();
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) {
    return NextResponse.json({ error: "Iniciá sesión para enviar el Asset a revisión." }, { status: 401 });
  }

  const { error } = await supabase.rpc("submit_asset_for_review", { p_asset_id: assetId });
  if (error) {
    const status = error.code === "42501" ? 403 : error.code === "P0002" ? 404 : 409;
    return NextResponse.json({ error: "No se pudo enviar el Asset a revisión. Verificá que esté en DRAFT." }, { status });
  }

  return NextResponse.json({ status: "ready_for_review" });
}
