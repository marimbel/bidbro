"use client";
// In-browser demo session: isolated per browser, persisted in localStorage, resettable.
// When Supabase is configured, the same actions map 1:1 onto the RPCs in supabase/migrations.
import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from "react";
import { initialState, reducer, type Action, type DemoState, type Persona } from "./state";
import { Bro } from "@/components/brand/bro";
import { asset } from "@/lib/asset";
import { getDemoSession } from "./session";
import { setLiveState } from "./selectors";

const KEY = "bidbro-demo-v1";
// Crew actions that can be captured offline and replayed later (each carries a client_ref = outbox id).
const SYNCABLE = new Set<Action["type"]>(["clock", "task_status", "report_issue", "photo", "request_correction"]);
function describe(a: Action): string {
  switch (a.type) {
    case "clock": return { clock_in: "Clock in", break_start: "Start break", break_end: "End break", clock_out: "Clock out" }[a.action];
    case "task_status": return a.status === "done" ? "Complete task" : "Update task";
    case "report_issue": return `Report issue: ${a.issue.title}`;
    case "photo": return `Photo: ${a.photo.caption}`;
    case "request_correction": return "Time correction request";
    default: return a.type;
  }
}
const MAX_AGE_MS = 24 * 60 * 60 * 1000;

type Ctx = { state: DemoState; dispatch: (a: Action) => string | null; hydrated: boolean };
const DemoCtx = createContext<Ctx | null>(null);

function load(): DemoState | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as DemoState;
    if (s.version !== 2 || Date.now() - new Date(s.createdAt).getTime() > MAX_AGE_MS) return null; // expire stale sessions
    return s;
  } catch {
    return null;
  }
}

export function DemoProvider({ children, persona }: { children: ReactNode; persona?: Persona }) {
  const [state, rawDispatch] = useReducer(
    (s: DemoState, a: Action | { type: "__replace"; state: DemoState }) => (a.type === "__replace" ? a.state : reducer(s, a)),
    undefined, () => initialState());
  const [hydrated, setHydrated] = useState(false);
  const loaded = useRef(false);

  useEffect(() => {
    // Static hosting has no middleware: send visitors without a demo session to the role picker.
    if (!getDemoSession()) { window.location.replace(asset(`/demo/?next=${encodeURIComponent(location.pathname)}`)); return; }
    const saved = load();
    if (saved) rawDispatch({ type: "__replace", state: saved });
    loaded.current = true;
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (persona && hydrated && state.persona !== persona) rawDispatch({ type: "persona", persona });
  }, [persona, hydrated, state.persona]);

  // Replay the offline outbox whenever connectivity returns.
  useEffect(() => {
    const replay = () => rawDispatch({ type: "outbox_replay" });
    window.addEventListener("online", replay);
    if (hydrated && navigator.onLine) replay();
    return () => window.removeEventListener("online", replay);
  }, [hydrated]);

  useEffect(() => {
    if (!loaded.current) return;
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage unavailable: demo still works in memory */ }
  }, [state]);

  // Validate first so invalid transitions surface as messages instead of crashing the reducer.
  const dispatch = useCallback((a: Action): string | null => {
    if (SYNCABLE.has(a.type) && typeof navigator !== "undefined" && !navigator.onLine) {
      const recordedAt = new Date().toISOString();
      const action = (a.type === "clock" ? { ...a, offline: true, at: recordedAt } : a) as Action;
      rawDispatch({ type: "outbox_add", item: { id: crypto.randomUUID(), action, label: describe(a), recordedAt, status: "queued" } });
      return null;
    }
    try {
      reducer(state, a);
      rawDispatch(a);
      return null;
    } catch (e) {
      return e instanceof Error ? e.message : "Action failed";
    }
  }, [state]);

  setLiveState(state);
  const value = useMemo(() => ({ state, dispatch, hydrated }), [state, dispatch, hydrated]);
  // Demo data is relative to "now" and lives in localStorage, so render only on the client to avoid hydration mismatches.
  if (!hydrated) return (
    <div role="status" aria-live="polite" className="flex min-h-dvh flex-col items-center justify-center gap-3 text-sm text-muted">
      <Bro variant="head" mood="thinking" animated className="h-16 w-auto" title="Loading" />
      Loading your demo…
    </div>
  );
  return <DemoCtx.Provider value={value}>{children}</DemoCtx.Provider>;
}

export function useDemo() {
  const ctx = useContext(DemoCtx);
  if (!ctx) throw new Error("useDemo must be used inside <DemoProvider>");
  return ctx;
}
