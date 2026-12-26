import { asOptionalString } from "@/lib/env";

export type PostgresClientOptions = {
  max: number;
  max_pipeline: number;
  prepare: boolean;
  idle_timeout: number;
  connect_timeout: number;
  max_lifetime: number;
  connection: {
    statement_timeout: number;
    lock_timeout: number;
  };
};

const TRANSACTION_POOLER_PORT = "6543";
const DEFAULT_POOL = 5;
const MAX_APP_POOL = 10;
/** The postgres.js default. */
const DEFAULT_MAX_PIPELINE = 100;

function parseConnectionUrl(connectionString: string): URL | null {
  try {
    return new URL(connectionString);
  } catch {
    return null;
  }
}

export function isTransactionPoolerUrl(connectionString: string): boolean {
  const url = parseConnectionUrl(connectionString);
  if (!url) {
    return false;
  }

  return (
    url.port === TRANSACTION_POOLER_PORT ||
    url.hostname.includes("pooler.supabase.com")
  );
}

export function resolvePostgresClientOptions(
  connectionString: string,
  poolMaxEnv = process.env.DATABASE_POOL_MAX,
): PostgresClientOptions {
  const transactionPooler = isTransactionPoolerUrl(connectionString);
  const configured = asOptionalString(poolMaxEnv);
  const parsed = configured ? Number.parseInt(configured, 10) : Number.NaN;
  const hasExplicitMax = Number.isInteger(parsed) && parsed > 0;
  // Transaction-mode Supavisor cannot pipeline: a query sent while another is
  // unanswered can hang forever. postgres.js pipelines whenever there are more
  // concurrent queries than connections, whatever the pool size. Static
  // generation renders many pages at once, so turn pipelining off for the
  // build (0 = one query in flight per connection, the rest queue). Never use
  // 0 at runtime: it breaks sql.begin(), which bookings and payments need.
  // Direct Supabase session URLs consume one limited database session per
  // live serverless instance. Keep that pool to one connection at runtime;
  // transaction pooler URLs can safely use the configured application pool.
  //
  // During `next build` there is a single build process, and static
  // generation runs several page workers that each read from the database
  // concurrently. On a direct session URL capped at 1 connection those reads
  // serialise onto one pipelined connection and blow the per-page build
  // timeout. Allow a small pool for the build phase only; this never runs on a
  // live serverless instance, so it does not affect the runtime session count.
  const isBuildPhase = process.env.NEXT_PHASE === "phase-production-build";
  const max = transactionPooler
    ? hasExplicitMax
      ? Math.min(parsed, MAX_APP_POOL)
      : DEFAULT_POOL
    : isBuildPhase
      ? DEFAULT_POOL
      : 1;

  return {
    max,
    max_pipeline:
      transactionPooler && isBuildPhase ? 0 : DEFAULT_MAX_PIPELINE,
    prepare: !transactionPooler,
    idle_timeout: 20,
    // Fail fast enough for Vercel to return the app's database fallback before
    // the serverless function reaches its invocation limit.
    connect_timeout: 8,
    // Recycle serverless connections before a stale pooled connection can
    // survive across invocations and keep public reads waiting indefinitely.
    max_lifetime: 300,
    // Bound database work as well as connection setup. These are startup
    // parameters, so they apply consistently to every query and transaction.
    connection: {
      statement_timeout: 8_000,
      lock_timeout: 3_000,
    },
  };
}
