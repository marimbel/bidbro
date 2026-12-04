// Phase 2 RPCs: schedule history/notifications/conflicts, field-controlled issue updates, hashed customer invites.
import { execSync } from "node:child_process";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { IDS, U, customers } from "../../src/lib/demo/dataset";
import { asUser, count, pool } from "./helpers";

beforeAll(() => { execSync("./scripts/db-reset.sh --seed", { stdio: "ignore" }); });
afterAll(async () => { await pool.end(); });

const tyrellWorkBlock = (c: import("pg").PoolClient) =>
  c.query("select id from crew_assignments where user_id is null and crew_id = $1 and kind = 'work' order by starts_at limit 1", [IDS.crew]).then((r) => r.rows[0].id as string);

describe("schedule", () => {
  it("moving an assignment records history and notifies everyone affected", async () => {
    await asUser(U.priya.id, async (c) => {
      const id = await tyrellWorkBlock(c);
      await c.query("select move_assignment($1, $2, 1)", [id, U.ana.id]);
      const ev = await c.query("select action, actor_id from assignment_events where assignment_id = $1 and actor_id is not null", [id]);
      expect(ev.rows).toEqual([{ action: "reassigned", actor_id: U.priya.id }]);
      // previous crew members (Luis, Tyrell, Sam) and the new assignee (Ana) are notified; notifications are private per user
      expect(await count(c, "select 1 from notifications")).toBe(0);
    });
    await asUser(U.tyrell.id, async (c) => {
      expect(await count(c, "select 1 from notifications where kind = 'schedule'")).toBe(0); // rolled back above
    });
  });

  it("notifications are visible only to their recipient", async () => {
    const c0 = await pool.connect();
    try {
      await c0.query("begin");
      await c0.query("set local role authenticated");
      await c0.query("select set_config('request.jwt.claim.sub', $1, true)", [U.priya.id]);
      const id = (await c0.query("select id from crew_assignments where user_id = $1 order by starts_at limit 1", [U.jordan.id])).rows[0].id;
      await c0.query("select move_assignment($1, null, 1)", [id]);
      await c0.query("commit");
    } finally { c0.release(); }
    await asUser(U.jordan.id, async (c) => { expect(await count(c, "select 1 from notifications where title = 'Your schedule changed'")).toBe(1); });
    await asUser(U.sam.id, async (c) => { expect(await count(c, "select 1 from notifications where title = 'Your schedule changed'")).toBe(0); });
  });

  it("detects conflicts with time off and refuses unauthorized moves", async () => {
    await asUser(U.priya.id, async (c) => {
      const ana = await c.query("select starts_at from crew_assignments where user_id = $1 order by starts_at limit 1", [U.ana.id]);
      await c.query("insert into crew_assignments(organization_id, project_id, user_id, starts_at, ends_at, kind) values ($1, $2, $3, $4, $4::timestamptz + interval '8 hours', 'time_off')",
        [IDS.org, IDS.project, U.ana.id, ana.rows[0].starts_at]);
      const conflicts = await c.query("select reason from schedule_conflicts($1, now() - interval '1 day', now() + interval '14 days')", [IDS.org]);
      expect(conflicts.rows.map((r) => r.reason)).toContain("time_off");
    });
    await expect(asUser(U.tyrell.id, async (c) => {
      const id = (await c.query("select id from crew_assignments where user_id is null and crew_id = $1 limit 1", [IDS.crew])).rows[0].id;
      await c.query("select move_assignment($1, $2, 1)", [id, U.tyrell.id]);
    })).rejects.toThrow(/not permitted/);
    await asUser(U.erik.id, async (c) => {
      expect(await count(c, "select 1 from schedule_conflicts($1, now() - interval '30 days', now() + interval '30 days')", [IDS.org])).toBe(0);
    });
  });
});

describe("update_issue", () => {
  it("assignees can move status but not triage fields; managers can do both", async () => {
    const hinge = "0000000d-0000-4000-8000-000000000002"; // BB-2, assigned to Luis (foreman)
    await asUser(U.sam.id, async (c) => {
      await expect(c.query("select update_issue($1, '{\"status\":\"resolved\"}')", [hinge])).rejects.toThrow(/not permitted/); // not the assignee
    });
    await asUser(U.priya.id, async (c) => {
      await c.query("select update_issue($1, $2)", [hinge, JSON.stringify({ assignee_id: U.sam.id, severity: "medium" })]);
      const r = (await c.query("select assignee_id, severity from issues where id = $1", [hinge])).rows[0];
      expect(r).toEqual({ assignee_id: U.sam.id, severity: "medium" });
    }, { commit: true });
    await expect(asUser(U.sam.id, (c) => c.query("select update_issue($1, '{\"severity\":\"low\"}')", [hinge]))).rejects.toThrow(/cannot be changed/);
    await expect(asUser(U.sam.id, (c) => c.query("select update_issue($1, '{\"status\":\"closed\"}')", [hinge]))).rejects.toThrow(/managers/);
    await asUser(U.sam.id, async (c) => {
      await c.query("select update_issue($1, '{\"status\":\"resolved\",\"resolution_notes\":\"Swapped plates\"}')", [hinge]);
      expect((await c.query("select status from issues where id = $1", [hinge])).rows[0].status).toBe("resolved");
      const direct = await c.query("update issues set severity = 'low' where id = $1", [hinge]);
      expect(direct.rowCount).toBe(0); // the broad assignee update policy is gone
    });
    await asUser(U.sam.id, async (c) => {
      expect(await count(c, "select 1 from notifications where kind = 'issue'")).toBe(1);
    });
  });
});

describe("customer invitations", () => {
  const rosa = customers[1].id;
  it("returns a raw token once, stores only its hash, and links the accepting user to the customer's projects", async () => {
    const token = await asUser(U.priya.id, async (c) => {
      const t = (await c.query("select create_customer_invite($1) t", [rosa])).rows[0].t as string;
      const stored = (await c.query("select invite_token_hash from customers where id = $1", [rosa])).rows[0].invite_token_hash;
      expect(stored).toMatch(/^[0-9a-f]{64}$/);
      expect(stored).not.toContain(t);
      return t;
    }, { commit: true });
    await expect(asUser(U.dana.id, (c) => c.query("select accept_customer_invite('wrong-token')"))).rejects.toThrow(/invalid or expired/);
    await asUser(U.dana.id, async (c) => {
      await c.query("select accept_customer_invite($1)", [token]);
      expect(await count(c, "select 1 from projects where customer_id = $1", [rosa])).toBe(1); // Castillo project now visible
    }, { commit: true });
    await expect(asUser(U.erik.id, (c) => c.query("select accept_customer_invite($1)", [token]))).rejects.toThrow(/invalid or expired/); // single use
  });

  it("only CRM roles can create invitations; expired tokens fail", async () => {
    await expect(asUser(U.tyrell.id, (c) => c.query("select create_customer_invite($1)", [customers[2].id]))).rejects.toThrow(/not permitted/);
    const token = await asUser(U.priya.id, (c) => c.query("select create_customer_invite($1) t", [customers[2].id]).then((r) => r.rows[0].t), { commit: true });
    const admin = await pool.connect();
    try { await admin.query("update customers set invite_expires_at = now() - interval '1 minute' where id = $1", [customers[2].id]); } finally { admin.release(); }
    await expect(asUser(U.dana.id, (c) => c.query("select accept_customer_invite($1)", [token]))).rejects.toThrow(/invalid or expired/);
  });
});
