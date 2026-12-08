import { PrismaClient } from "@prisma/client";

// Singleton: avoids spinning up new clients during hot-reload in dev,
// and avoids exhausting the Supabase pooler's connection cap in prod.
const globalForPrisma = globalThis as unknown as { prisma: ReturnType<typeof make> | undefined; dbDownUntil?: number };

const OP_TIMEOUT_MS = 8000;
const COOL_OFF_MS = 30_000;

/**
 * Every query races a timeout, and after a failure we fail fast for 30s
 * instead of letting each request hang on an unreachable database. Callers
 * catch and answer with `ledgerOffline`.
 */
function make() {
  const base = new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });
  return base.$extends({
    query: {
      async $allOperations({ args, query }) {
        if ((globalForPrisma.dbDownUntil ?? 0) > Date.now()) throw new Error("database unavailable (cooling off)");
        let timer: ReturnType<typeof setTimeout> | undefined;
        try {
          return await Promise.race([
            query(args),
            new Promise<never>((_, rej) => {
              timer = setTimeout(() => rej(new Error("database timeout")), OP_TIMEOUT_MS);
            }),
          ]);
        } catch (e) {
          const msg = e instanceof Error ? e.message : String(e);
          // Only connection-level failures trip the breaker, not constraint errors.
          if (/timeout|can't reach|ENOTFOUND|tenant|connect|P1001|P1002|P1017/i.test(msg)) {
            globalForPrisma.dbDownUntil = Date.now() + COOL_OFF_MS;
          }
          throw e;
        } finally {
          clearTimeout(timer);
        }
      },
    },
  });
}

export const prisma = globalForPrisma.prisma ?? make();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
