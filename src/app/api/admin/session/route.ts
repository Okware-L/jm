import { NextResponse } from "next/server";
import { checkSuperadmin } from "@/lib/server/require-superadmin";

export const dynamic = "force-dynamic";

/** Server-verified admin check for client use. Never accepts client-supplied claims. */
export async function GET() {
  const denial = await checkSuperadmin();
  return NextResponse.json({ ok: denial === null, reason: denial }, { status: denial ? 403 : 200 });
}
