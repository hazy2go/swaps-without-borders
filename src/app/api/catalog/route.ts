import { NextResponse } from "next/server";
import { getCatalog } from "@/lib/catalog";

export const runtime = "nodejs";
export const revalidate = 300;

/** Every network and token SODAX routes today, with stock flags and oracle prices. */
export async function GET() {
  try {
    const data = await getCatalog();
    return NextResponse.json(data, { headers: { "cache-control": "public, s-maxage=300, stale-while-revalidate=600" } });
  } catch (e) {
    console.error("[/api/catalog]", e instanceof Error ? e.message : e);
    return NextResponse.json({ error: "catalog unavailable" }, { status: 502 });
  }
}
