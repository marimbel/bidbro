"use client";
// Private prospecting tool: find Bay Area businesses that could benefit from BidBro, track outreach.
// Stores only Google place IDs + our status in this browser (Google Maps terms); names come from live results.
import { useEffect, useState } from "react";
import { Download, ExternalLink, Loader2, Search, ShieldAlert } from "lucide-react";
import { BidBroWordmark } from "@/components/brand/bro";
import { Badge, Button, Card, Input, Label, Select } from "@/components/ui/primitives";
import { BAY_AREA_CITIES, TRADES } from "@/lib/real/places";
import { api } from "@/lib/real/api";
import type { MapsPlace, ProspectResponse } from "@/lib/real/schemas";

type Status = "new" | "contacted" | "interested" | "claimed" | "not_a_fit";
type Tracked = { placeId: string; trade: string; city: string; status: Status; note?: string; updatedAt: string };
const KEY = "bidbro-prospects-v1";

export default function Prospects() {
  const [token, setToken] = useState("");
  const [trade, setTrade] = useState(TRADES[0]);
  const [city, setCity] = useState("Oakland");
  const [results, setResults] = useState<(MapsPlace & { trade: string; city: string })[]>([]);
  const [tracked, setTracked] = useState<Record<string, Tracked>>({});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { try { setTracked(JSON.parse(localStorage.getItem(KEY) ?? "{}")); setToken(sessionStorage.getItem("bb-admin") ?? ""); } catch { /* ignore */ } }, []);
  const save = (t: Record<string, Tracked>) => { setTracked(t); localStorage.setItem(KEY, JSON.stringify(t)); };

  async function find() {
    setErr(null); setBusy(true); sessionStorage.setItem("bb-admin", token);
    try {
      const r = await api<ProspectResponse>("prospects", { json: { trade, city }, headers: { "x-admin-token": token } });
      setResults((cur) => [...r.places.map((p) => ({ ...p, trade, city })), ...cur.filter((c) => !r.places.some((p) => p.placeId === c.placeId))]);
    } catch (e) { setErr(e instanceof Error ? e.message : "Search failed."); } finally { setBusy(false); }
  }
  const setStatus = (p: MapsPlace & { trade: string; city: string }, status: Status) => {
    if (!p.placeId) return;
    save({ ...tracked, [p.placeId]: { placeId: p.placeId, trade: p.trade, city: p.city, status, note: tracked[p.placeId]?.note, updatedAt: new Date().toISOString() } });
  };
  function exportCsv() {
    const rows = [["place_id", "trade", "city", "status", "updated_at"], ...Object.values(tracked).map((t) => [t.placeId, t.trade, t.city, t.status, t.updatedAt])];
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob([rows.map((r) => r.join(",")).join("\n")], { type: "text/csv" })), download: "bidbro-prospects.csv" });
    a.click();
  }
  const counts = Object.values(tracked).reduce<Record<string, number>>((a, t) => ({ ...a, [t.status]: (a[t.status] ?? 0) + 1 }), {});

  return (
    <div className="min-h-dvh">
      <header className="flex h-14 items-center gap-3 border-b border-line bg-surface px-6"><BidBroWordmark height={24} /><Badge tone="danger"><ShieldAlert className="size-3" /> Internal: prospect finder</Badge></header>
      <main id="main" className="mx-auto max-w-6xl px-6 py-6">
        <h1 className="text-xl font-semibold">Find businesses to invite</h1>
        <p className="mt-1 max-w-3xl text-sm text-muted">Searches Google Maps (via Gemini) for Bay Area businesses by trade. Nobody is listed publicly until they claim a profile. Only Google place IDs and your outreach status are saved; business names are shown from live results.
          Cold email must follow CAN-SPAM (identify BidBro, include a physical address and an unsubscribe option).</p>
        <Card className="mt-4 grid gap-3 p-4 md:grid-cols-[1fr_1fr_1fr_auto]">
          <div className="grid gap-1"><Label htmlFor="tok">Admin token</Label><Input id="tok" type="password" autoComplete="off" value={token} onChange={(e) => setToken(e.target.value)} /></div>
          <div className="grid gap-1"><Label htmlFor="tr">Trade</Label><Select id="tr" value={trade} onChange={(e) => setTrade(e.target.value)}>{TRADES.map((t) => <option key={t}>{t}</option>)}</Select></div>
          <div className="grid gap-1"><Label htmlFor="ci">City</Label><Select id="ci" value={city} onChange={(e) => setCity(e.target.value)}>{BAY_AREA_CITIES.map((c) => <option key={c.name}>{c.name}</option>)}</Select></div>
          <Button className="self-end" onClick={find} disabled={busy || !token}>{busy ? <Loader2 className="animate-spin" /> : <Search />} Find</Button>
        </Card>
        {err && <p role="alert" className="mt-3 text-sm text-danger">{err}</p>}
        <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">{(["new", "contacted", "interested", "claimed", "not_a_fit"] as Status[]).map((s) => <Badge key={s}>{s.replace("_", " ")}: {counts[s] ?? 0}</Badge>)}
          <Button size="sm" variant="secondary" className="ml-auto" onClick={exportCsv} disabled={!Object.keys(tracked).length}><Download /> Export tracked (CSV)</Button></div>
        <Card className="mt-3 overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-line text-left text-xs text-muted"><th className="px-4 py-2">Business (Google Maps)</th><th className="px-4 py-2">Trade · city</th><th className="px-4 py-2">Status</th></tr></thead>
            <tbody>
              {!results.length && <tr><td colSpan={3} className="px-4 py-6 text-center text-muted">Run a search. Previously tracked businesses: {Object.keys(tracked).length}.</td></tr>}
              {results.map((p) => (
                <tr key={p.placeId ?? p.uri} className="border-b border-line last:border-0">
                  <td className="px-4 py-2"><a href={p.uri} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-primary hover:underline">{p.title} <ExternalLink className="size-3" /></a></td>
                  <td className="px-4 py-2 text-muted">{p.trade} · {p.city}</td>
                  <td className="px-4 py-2"><Select aria-label={`Status for ${p.title}`} className="h-8 w-40" value={p.placeId ? tracked[p.placeId]?.status ?? "new" : "new"} disabled={!p.placeId}
                    onChange={(e) => setStatus(p, e.target.value as Status)}>{["new", "contacted", "interested", "claimed", "not_a_fit"].map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}</Select></td>
                </tr>))}
            </tbody>
          </table>
        </Card>
        <p className="mt-3 text-[11px] text-muted">Results from Google Maps.</p>
      </main>
    </div>
  );
}
