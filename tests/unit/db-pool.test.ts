import { describe, expect, it, vi } from "vitest";

import { resolvePostgresClientOptions } from "@/lib/db/postgres-options";

describe("postgres client pool options", () => {
  it("uses one session connection for direct Postgres URLs", () => {
    expect(
      resolvePostgresClientOptions(
        "postgres://postgres:postgres@127.0.0.1:54322/postgres",
        "",
      ),
    ).toEqual({
      max: 1,
      max_pipeline: 100,
      prepare: true,
      idle_timeout: 20,
      connect_timeout: 8,
      max_lifetime: 300,
      connection: {
        statement_timeout: 8_000,
        lock_timeout: 3_000,
      },
    });
  });

  it("turns pipelining off on the transaction pooler during a build only", () => {
    const url =
      "postgres://postgres.abc:secret@aws-0-eu-west-1.pooler.supabase.com:6543/postgres";
    // 0 breaks transactions, so it must never reach the running site.
    expect(resolvePostgresClientOptions(url, "").max_pipeline).toBe(100);

    vi.stubEnv("NEXT_PHASE", "phase-production-build");
    expect(resolvePostgresClientOptions(url, "").max_pipeline).toBe(0);
    vi.unstubAllEnvs();
  });

  it("disables prepared statements on the transaction pooler and allows concurrent queries", () => {
    expect(
      resolvePostgresClientOptions(
        "postgres://postgres.abc:secret@aws-0-eu-west-1.pooler.supabase.com:6543/postgres",
        "",
      ),
    ).toEqual({
      max: 5,
      max_pipeline: 100,
      prepare: false,
      idle_timeout: 20,
      connect_timeout: 8,
      max_lifetime: 300,
      connection: {
        statement_timeout: 8_000,
        lock_timeout: 3_000,
      },
    });
  });

  it("honors an explicit DATABASE_POOL_MAX of 1 on the transaction pooler", () => {
    expect(
      resolvePostgresClientOptions(
        "postgres://postgres.abc:secret@aws-0-eu-west-1.pooler.supabase.com:6543/postgres",
        "1",
      ).max,
    ).toBe(1);
  });

  it("ignores an oversized session pool setting for direct URLs", () => {
    expect(
      resolvePostgresClientOptions(
        "postgres://postgres:postgres@127.0.0.1:54322/postgres",
        "25",
      ).max,
    ).toBe(1);
  });
});
