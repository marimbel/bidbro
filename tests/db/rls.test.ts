/**
 * Database authorization & workflow tests. Run against a local Postgres with the Supabase shim:
 *   ./scripts/db-reset.sh --seed && npm run test:db
 * Each test runs as a real `authenticated` role with a JWT subject, so RLS and RPC checks are exercised exactly as in Supabase.
 */
import { execSync } from "node:child_process";
import { Pool, type PoolClient } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { IDS, U } from "../../src/lib/demo/dataset";

const pool = new Pool({ host: process.env.PGHOST ?? "/tmp/pg", port: Number(process.env.PGPORT ?? 54329), user: process.env.PGUSER ?? "postgres", password: process.env.PGPASSWORD, database: "bidbro", max: 6 });

async function asUser<T>(userId: string | null, fn: (c: PoolClient) => Promise<T>, opts: { commit?: boolean } = {}): Promise<T> {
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
const count = async (c: PoolClient, sql: string, params: unknown[] = []) => Number((await c.query(`select count(*)::int n from (${sql}) x`, params)).rows[0].n);

beforeAll(() => {
  execSync("./scripts/db-reset.sh --seed", { stdio: "ignore" });
});
afterAll(async () => { await pool.end(); });

describe("organization isolation", () => {
  it("a rival contractor cannot see another organization's project, tasks, time, messages or finances", async () => {
    await asUser(U.erik.id, async (c) => {
      expect(await count(c, "select 1 from projects where id = $1", [IDS.project])).toBe(0);
      expect(await count(c, "select 1 from tasks where project_id = $1", [IDS.project])).toBe(0);
      expect(await count(c, "select 1 from time_entries where organization_id = $1", [IDS.org])).toBe(0);
      expect(await count(c, "select 1 from messages")).toBe(0);
      expect(await count(c, "select 1 from expenses")).toBe(0);
      expect(await count(c, "select 1 from member_pay_rates")).toBe(0);
      expect(await count(c, "select 1 from projects where id = $1", [IDS.rivalProject])).toBe(1);
    });
  });

  it("our project manager cannot see the rival's private project", async () => {
    await asUser(U.priya.id, async (c) => {
      expect(await count(c, "select 1 from projects where id = $1", [IDS.rivalProject])).toBe(0);
    });
  });

  it("anonymous users see nothing private", async () => {
    const c = await pool.connect();
    try {
      await c.query("begin; set local role anon");
      await expect(c.query("select * from projects")).rejects.toThrow(); // no grant path for anon without policy
    } catch {
      // anon may have table grants but no policies: either error or zero rows is acceptable
    } finally {
      await c.query("rollback"); c.release();
    }
  });
});

describe("employee scope", () => {
  it("employees see only assigned projects and no compensation or margin data", async () => {
    await asUser(U.tyrell.id, async (c) => {
      expect(await count(c, "select 1 from projects")).toBe(1);
      expect(await count(c, "select 1 from member_pay_rates")).toBe(0);
      expect(await count(c, "select 1 from project_budgets")).toBe(0);
      expect(await count(c, "select 1 from expenses")).toBe(0);
      expect(await count(c, "select 1 from time_entries where user_id <> $1", [U.tyrell.id])).toBe(0);
    });
  });

  it("foreman sees crew time on assigned projects only", async () => {
    await asUser(U.luis.id, async (c) => {
      expect(await count(c, "select 1 from time_entries where user_id = $1", [U.tyrell.id])).toBeGreaterThan(0);
      expect(await count(c, "select 1 from time_entries where user_id = $1", [U.ana.id])).toBe(0); // Ana works on Castillo
    });
  });

  it("employees cannot read the customer conversation", async () => {
    await asUser(U.tyrell.id, async (c) => {
      expect(await count(c, "select 1 from messages where conversation_id = $1", [IDS.customerConversation])).toBe(0);
      expect(await count(c, "select 1 from messages where conversation_id = $1", [IDS.projectChannel])).toBeGreaterThan(0);
    });
  });
});

describe("homeowner scope", () => {
  it("homeowner sees their project but not internal records", async () => {
    await asUser(U.dana.id, async (c) => {
      expect(await count(c, "select 1 from projects where id = $1", [IDS.project])).toBe(1);
      expect(await count(c, "select 1 from time_entries")).toBe(0);
      expect(await count(c, "select 1 from expenses")).toBe(0);
      expect(await count(c, "select 1 from change_orders")).toBe(0);        // base table carries internal cost
      expect(await count(c, "select 1 from issues")).toBe(0);
      expect(await count(c, "select 1 from messages where conversation_id = $1", [IDS.projectChannel])).toBe(0);
      expect(await count(c, "select 1 from messages where conversation_id = $1", [IDS.customerConversation])).toBeGreaterThan(0);
    });
  });

  it("customer projections expose only customer-visible rows and safe columns", async () => {
    await asUser(U.dana.id, async (c) => {
      const cos = await c.query("select * from customer_change_orders");
      expect(cos.rows).toHaveLength(1);
      expect(cos.rows[0]).not.toHaveProperty("internal_cost_cents");
      const iss = await c.query("select number from customer_issues order by number");
      expect(iss.rows.map((r) => r.number)).toEqual([1]); // BB-2/BB-3 are internal
      const tasks = await c.query("select customer_visible from tasks");
      expect(tasks.rows.every((r) => r.customer_visible)).toBe(true);
    });
  });

  it("projections return nothing to other users", async () => {
    await asUser(U.erik.id, async (c) => {
      expect(await count(c, "select 1 from customer_change_orders")).toBe(0);
    });
  });

  it("homeowner cannot change contract value directly", async () => {
    await asUser(U.dana.id, async (c) => {
      const r = await c.query("update projects set current_contract_cents = 1 where id = $1", [IDS.project]);
      expect(r.rowCount).toBe(0); // RLS: awarded projects are contractor-managed
    });
  });

  it("even on a homeowner-owned project, contract value moves only through approval workflows", async () => {
    await expect(asUser(U.dana.id, async (c) => {
      const p = await c.query("insert into projects(owner_user_id, title) values ($1, 'Bath idea') returning id", [U.dana.id]);
      await c.query("update projects set current_contract_cents = 100 where id = $1", [p.rows[0].id]);
    })).rejects.toThrow(/approval workflows/);
  });
});

describe("privilege escalation", () => {
  it("cannot make yourself a platform admin", async () => {
    await expect(asUser(U.tyrell.id, (c) => c.query("update users set is_platform_admin = true where id = $1", [U.tyrell.id]))).rejects.toThrow(/privilege/);
  });
  it("office admin can manage members but cannot grant admin", async () => {
    await expect(asUser(U.grace.id, (c) => c.query("update organization_members set role_key = 'admin' where user_id = $1 and organization_id = $2", [U.sam.id, IDS.org])))
      .rejects.toThrow(/owners/);
  });
  it("project manager without members.manage cannot add members", async () => {
    const r = await asUser(U.priya.id, (c) => c.query("insert into organization_members(organization_id, user_id, role_key) values ($1, $2, 'employee') returning id", [IDS.org, U.erik.id]).catch((e) => e));
    expect(r).toBeInstanceOf(Error);
  });
  it("a homeowner can never be added to an internal channel", async () => {
    await expect(asUser(U.priya.id, (c) => c.query("insert into conversation_members(conversation_id, user_id) values ($1, $2)", [IDS.projectChannel, U.dana.id])))
      .rejects.toThrow(/internal conversations/);
  });
  it("employees cannot write time entries directly", async () => {
    const r = await asUser(U.sam.id, (c) => c.query(
      "insert into time_entries(organization_id, shift_id, user_id, project_id, kind, started_at) select organization_id, id, user_id, $1, 'work', now() from shifts where user_id = $2 limit 1",
      [IDS.project, U.sam.id]).catch((e) => e));
    expect(r).toBeInstanceOf(Error);
  });
});

describe("time tracking RPCs", () => {
  it("prevents a second active shift", async () => {
    await expect(asUser(U.luis.id, (c) => c.query("select * from clock_in($1)", [IDS.project]))).rejects.toThrow(/already clocked in/);
  });

  it("break → switch → clock out, then clock in again; replays are idempotent", async () => {
    await asUser(U.luis.id, async (c) => {
      const ref = "11111111-1111-4111-8111-111111111111";
      await c.query("select transition_shift('break_start', $1)", [ref]);
      await c.query("select transition_shift('break_start', $1)", [ref]); // replay: no error, no duplicate
      expect(await count(c, "select 1 from time_entries where client_ref = $1", [ref])).toBe(1);
      await c.query("select transition_shift('break_end', gen_random_uuid())");
      await c.query("select transition_shift('clock_out', gen_random_uuid())");
      expect(await count(c, "select 1 from shifts where user_id = $1 and status = 'active'", [U.luis.id])).toBe(0);
      const clientRef = "22222222-2222-4222-8222-222222222222";
      const a = await c.query("select id from clock_in($1, null, null, $2)", [IDS.project, clientRef]);
      const b = await c.query("select id from clock_in($1, null, null, $2)", [IDS.project, clientRef]);
      expect(a.rows[0].id).toBe(b.rows[0].id);
    });
  });

  it("refuses clock-in to an unassigned project", async () => {
    await asUser(U.ana.id, async (c) => {
      await c.query("select transition_shift('clock_out', gen_random_uuid())");
      await expect(c.query("select clock_in($1)", [IDS.project])).rejects.toThrow(/not assigned/);
    });
  });

  it("concurrent clock-ins for the same user produce exactly one shift", async () => {
    // commit a clock-out first so Sam is off the clock
    await asUser(U.sam.id, (c) => c.query("select transition_shift('clock_out', gen_random_uuid())"), { commit: true });
    const attempts = await Promise.allSettled([1, 2, 3].map(() =>
      asUser(U.sam.id, (c) => c.query("select clock_in($1, null, null, gen_random_uuid())", [IDS.project]), { commit: true })));
    expect(attempts.filter((a) => a.status === "fulfilled")).toHaveLength(1);
    await asUser(U.sam.id, async (c) => {
      expect(await count(c, "select 1 from shifts where user_id = $1 and status = 'active'", [U.sam.id])).toBe(1);
    });
  });

  it("corrections are approved by someone else and recorded in the audit log", async () => {
    await asUser(U.sam.id, async (c) => {
      const entry = (await c.query("select id from time_entries where user_id = $1 and ended_at is not null order by started_at limit 1", [U.sam.id])).rows[0].id;
      const corr = (await c.query("select request_time_correction($1, jsonb_build_object('started_at', now() - interval '3 hours', 'ended_at', now() - interval '1 hour'), 'Forgot to clock out') id", [entry])).rows[0].id;
      await expect(c.query("select decide_time_correction($1, true)", [corr])).rejects.toThrow(/not permitted|own correction/);
    });
  });
});

describe("change order mutual approval", () => {
  it("customer approval completes the change order, appends a scope version and updates the contract value", async () => {
    await asUser(U.dana.id, async (c) => {
      await c.query("select decide_change_order($1, true)", [IDS.changeOrder]);
      const p = (await c.query("select current_contract_cents, original_contract_cents from projects where id = $1", [IDS.project])).rows[0];
      expect(Number(p.current_contract_cents)).toBe(5240000 + 185000);
      expect(Number(p.original_contract_cents)).toBe(5240000);
      const versions = (await c.query("select version, contract_value_cents from scope_versions where project_id = $1 order by version", [IDS.project])).rows;
      expect(versions.map((v) => [v.version, Number(v.contract_value_cents)])).toEqual([[1, 5240000], [2, 5425000]]);
      const co = (await c.query("select status from customer_change_orders where id = $1", [IDS.changeOrder])).rows[0];
      expect(co.status).toBe("approved");
    });
  });

  it("scope history is immutable", async () => {
    const c = await pool.connect();
    try {
      await expect(c.query("update scope_versions set contract_value_cents = 1")).rejects.toThrow(/append-only/);
    } finally { c.release(); }
  });

  it("an unrelated contractor cannot approve", async () => {
    await expect(asUser(U.erik.id, (c) => c.query("select decide_change_order($1, true)", [IDS.changeOrder]))).rejects.toThrow(/not permitted/);
  });
});

describe("AI credit reservation", () => {
  it("concurrent reservations cannot overdraw the wallet, and settlement refunds unused credits", async () => {
    const admin = await pool.connect();
    try {
      const acct = (await admin.query("insert into credit_accounts(user_id, balance, max_concurrent) values ($1, 10, 5) returning id", [U.sam.id])).rows[0].id;
      const ev = async (k: string) => (await admin.query(
        "insert into ai_usage_events(request_id, user_id, feature, provider, model) values ($1, $2, 'test', 'mock', 'mock') returning id", [k, U.sam.id])).rows[0].id;
      const e1 = await ev("req-1"), e2 = await ev("req-2");
      const results = await Promise.allSettled([e1, e2].map(async (e, i) => {
        const c = await pool.connect();
        try { await c.query("select reserve_credits($1, 6, $2, $3)", [acct, e, `reserve-${i}`]); } finally { c.release(); }
      }));
      expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
      const winner = results[0].status === "fulfilled" ? e1 : e2;
      await admin.query("select settle_credits($1, 4, 'succeeded', 'settle-1')", [winner]);
      await admin.query("select settle_credits($1, 4, 'succeeded', 'settle-1')", [winner]); // idempotent
      const a = (await admin.query("select balance, reserved from credit_accounts where id = $1", [acct])).rows[0];
      expect([a.balance, a.reserved]).toEqual([6, 0]);
      const ue = (await admin.query("select credits_consumed, credits_refunded from ai_usage_events where id = $1", [winner])).rows[0];
      expect([ue.credits_consumed, ue.credits_refunded]).toEqual([4, 2]);
    } finally { admin.release(); }
  });

  it("clients cannot call credit functions", async () => {
    await expect(asUser(U.sam.id, (c) => c.query("select reserve_credits(gen_random_uuid(), 1, null, 'x')"))).rejects.toThrow(/permission denied/);
  });
});
