import { NextResponse } from "next/server";
import { getPot } from "@/lib/pot";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** The live pot: fees earned by the charity wallet, per asset, priced by the solver oracle. */
export async function GET() {
  try {
    const data = await getPot();
    return NextResponse.json(data, { headers: { "cache-control": "public, s-maxage=30, stale-while-revalidate=60" } });
  } catch (e) {
    console.error("[/api/pot]", e instanceof Error ? e.message : e);
    return NextResponse.json({ error: "pot unavailable" }, { status: 502 });
  }
}
