import { NextResponse } from "next/server";
import { swapsFetch } from "@/lib/sodaxApi";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { CHARITY_WALLET, FEE_BPS } from "@/lib/charity";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Same-origin proxy to the SODAX Swaps API (https://api.sodax.com/v1/swaps).
 *
 * The browser never sees the API key: it calls /api/sodax/<path> and this
 * route forwards with the key added. Only the endpoints a swap needs are
 * forwarded. Every request that builds an intent gets the charity partner fee
 * written in here, on the server, replacing anything the client sent, so no
 * swap built with this key can skip the 0.1% or send it anywhere else.
 */

const GET_PATHS = new Set(["tokens", "deadline", "submit-tx/status"]);
const POST_PATHS = new Set([
  "quote",
  "allowance/check",
  "approve",
  "intents",
  "submit-tx",
  "intents/cancel",
  "trustline/check",
  "trustline/build",
]);

/** Paths whose body builds a create-intent transaction. */
const BUILDS_INTENT = new Set(["intents", "quote"]);

const CHARITY_FEE = { address: CHARITY_WALLET, percentage: FEE_BPS };

const LIMIT_PER_MIN = 150;

function isTokensPath(path: string): boolean {
  return path === "tokens" || /^tokens\/[A-Za-z0-9.\-]{1,40}$/.test(path);
}

async function forward(req: Request, segments: string[], method: "GET" | "POST") {
  const rl = rateLimit(`sodax:${clientIp(req)}`, { limit: LIMIT_PER_MIN, windowMs: 60_000 });
  if (!rl.allowed) {
    return NextResponse.json({ error: "too many requests" }, { status: 429, headers: { "retry-after": "10" } });
  }

  const path = segments.join("/");
  const allowed = method === "GET" ? GET_PATHS.has(path) || isTokensPath(path) : POST_PATHS.has(path);
  if (!allowed) return NextResponse.json({ error: "not found" }, { status: 404 });

  const url = new URL(req.url);
  let body: unknown;
  if (method === "POST") {
    const len = Number(req.headers.get("content-length") ?? 0);
    if (len > 64_000) return NextResponse.json({ error: "payload too large" }, { status: 413 });
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "invalid json" }, { status: 400 });
    }
    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      return NextResponse.json({ error: "body must be an object" }, { status: 400 });
    }
    const b = body as Record<string, unknown>;
    // No delivery hooks through this key: output goes to the address the user typed.
    delete b.hook;
    if (BUILDS_INTENT.has(path)) b.partnerFee = CHARITY_FEE;
    else delete b.partnerFee;
  }

  const search =
    method === "GET" ? url.search : url.searchParams.get("includeTxData") === "true" ? "?includeTxData=true" : "";

  try {
    const { status, body: out } = await swapsFetch(`/${path}`, { method, body, search });
    return NextResponse.json(out, {
      status,
      headers: { "cache-control": isTokensPath(path) && status === 200 ? "public, max-age=300" : "no-store" },
    });
  } catch (e) {
    console.error("[sodax proxy]", path, e instanceof Error ? e.message : e);
    return NextResponse.json({ error: "SODAX API unreachable" }, { status: 502 });
  }
}

export async function GET(req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  return forward(req, (await params).path, "GET");
}

export async function POST(req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  return forward(req, (await params).path, "POST");
}
