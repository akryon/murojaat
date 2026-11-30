import postgres from "postgres";
import { SCHEMA_SQL } from "./schema";
import { seedDemo } from "./seed";

declare global {
  // eslint-disable-next-line no-var
  var __ovozSql: postgres.Sql | undefined;
  // eslint-disable-next-line no-var
  var __ovozReady: Promise<void> | undefined;
}

function makeClient() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set. Copy .env.example to .env.local and fill it in.");
  const local = /localhost|127\.0\.0\.1/.test(url);
  return postgres(url, {
    max: 5,
    ssl: local ? false : "require",
    idle_timeout: 20,
    connect_timeout: 15,
    // Pooled serverless Postgres (Neon/Supabase pooler) does not support prepared statements.
    prepare: false,
    onnotice: () => {},
  });
}

export const sql: postgres.Sql = globalThis.__ovozSql ?? (globalThis.__ovozSql = makeClient());

// Creates tables and loads demo data on the first request, so a fresh
// deployment needs no manual migration step.
async function init() {
  await sql.begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(424242)`;
    await tx.unsafe(SCHEMA_SQL);
    const [{ n }] = await tx`select count(*)::int as n from issues`;
    if (n === 0) await seedDemo(tx);
  });
}

export function ready() {
  if (!globalThis.__ovozReady) {
    globalThis.__ovozReady = init().catch((e) => {
      globalThis.__ovozReady = undefined;
      throw e;
    });
  }
  return globalThis.__ovozReady;
}

export function trackingCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 6; i++) s += alphabet[Math.floor(Math.random() * alphabet.length)];
  return `OV-${s}`;
}
