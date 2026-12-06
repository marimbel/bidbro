"use client";
import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2, MapPin } from "lucide-react";
import { SiteShell } from "@/components/site/site-shell";
import { MicButton } from "@/components/site/mic-button";
import { Button, Card, Label, Select } from "@/components/ui/primitives";
import { MapsResults } from "@/components/real/maps-results";
import { BAY_AREA_CITIES, DEFAULT_CITY, TRADES, VENDOR_TYPES } from "@/lib/real/places";
import { api } from "@/lib/real/api";
import type { ProsResponse } from "@/lib/real/schemas";

function Pros() {
  const params = useSearchParams();
  const [query, setQuery] = useState("");
  const [city, setCity] = useState(DEFAULT_CITY.name);
  const [res, setRes] = useState<ProsResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  async function search(q = query) {
    if (q.trim().length < 2) return;
    setErr(null); setBusy(true);
    try { setRes(await api<ProsResponse>("pros", { json: { query: q, city } })); }
    catch (e) { setErr(e instanceof Error ? e.message : "Search failed."); } finally { setBusy(false); }
  }
  useEffect(() => { const q = params.get("q"); if (q) setQuery(q); }, [params]);
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Find local pros & vendors</h1>
      <p className="mt-1 max-w-2xl text-muted">Contractors, designers, tradespeople, artisans and showrooms across the Bay Area, found on Google Maps.</p>
      <Card className="mt-5 p-4">
        <form className="grid gap-3 md:grid-cols-[1fr_200px_auto]" onSubmit={(e) => { e.preventDefault(); search(); }}>
          <div className="grid gap-1"><Label htmlFor="q">What do you need?</Label>
            <div className="flex gap-2"><input id="q" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="e.g. Japandi interior designer, tile showroom, roofer for a flat roof" className="h-9 flex-1 rounded-bb border border-line px-3 text-sm" />
              <MicButton label="Say what you need" onText={(t, final) => { setQuery(t); if (final) search(t); }} /></div></div>
          <div className="grid gap-1"><Label htmlFor="city">Near</Label><Select id="city" value={city} onChange={(e) => setCity(e.target.value)}>{BAY_AREA_CITIES.map((c) => <option key={c.name}>{c.name}</option>)}</Select></div>
          <Button type="submit" className="self-end" disabled={busy}>{busy ? <Loader2 className="animate-spin" /> : <MapPin />} Search</Button>
        </form>
        <div className="mt-3 flex flex-wrap gap-1.5">{[...TRADES.slice(0, 10), ...VENDOR_TYPES.slice(0, 4)].map((t) => (
          <button key={t} onClick={() => { setQuery(t); search(t); }} className="rounded-full border border-line px-2.5 py-1 text-xs hover:bg-lightblue">{t}</button>))}</div>
      </Card>
      {err && <p role="alert" className="mt-4 text-sm text-danger">{err}</p>}
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
        <div>{res ? <MapsResults result={res} /> : <p className="text-sm text-muted">Search to see results.</p>}</div>
        <Card className="self-start p-4"><p className="text-sm font-semibold">BidBro members</p><p className="mt-1 text-sm text-muted">Businesses that claim a BidBro profile appear here with their portfolio, services and reviews. None in this area yet.</p>
          <Link href="/for-pros" className="mt-3 inline-block text-sm font-medium text-primary hover:underline">Are you a pro? Get listed →</Link></Card>
      </div>
    </>
  );
}

export default function ProsPage() { return <SiteShell><Suspense><Pros /></Suspense></SiteShell>; }
