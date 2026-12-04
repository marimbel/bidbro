import { Pool, type PoolClient } from "pg";

export const pool = new Pool({ host: process.env.PGHOST ?? "/tmp/pg", port: Number(process.env.PGPORT ?? 54329), user: process.env.PGUSER ?? "postgres",
  password: process.env.PGPASSWORD, database: "bidbro", max: 6 });

/** Run fn as the `authenticated` role with the given JWT subject (RLS applies). Rolls back unless commit. */
export async function asUser<T>(userId: string | null, fn: (c: PoolClient) => Promise<T>, opts: { commit?: boolean } = {}): Promise<T> {
  const c = await pool.connect();
  try {
    await c.query("begin");
    await c.query("set local role authenticated");
    await c.query("select set_config('request.jwt.claim.sub', $1, true)", [userId ?? ""]);
    const result = await fn(c);
    await c.query(opts.commit ? "commit" : "rollback");
    return result;
  } catch (e) {
    await c.query("rollback").catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}
export const count = async (c: PoolClient, sql: string, params: unknown[] = []) => Number((await c.query(`select count(*)::int n from (${sql}) x`, params)).rows[0].n);
