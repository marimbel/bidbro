import { ExternalLink, MapPin } from "lucide-react";
import type { ProsResponse } from "@/lib/real/schemas";

/** Google Maps–grounded places with required attribution. Names/links are shown live, not stored by BidBro. */
export function MapsResults({ result }: { result: Pick<ProsResponse, "summary" | "places"> }) {
  return (
    <div className="space-y-3">
      {result.places.length ? (
        <ul className="divide-y divide-line rounded-bb border border-line">{result.places.map((pl) => (
          <li key={pl.placeId ?? pl.uri} className="flex items-center gap-3 px-3 py-2.5 text-sm">
            <MapPin className="size-4 shrink-0 text-secondary-ink" aria-hidden />
            <span className="flex-1 font-medium">{pl.title}</span>
            <a href={pl.uri} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">View on Google Maps <ExternalLink className="size-3" /></a>
          </li>))}</ul>
      ) : <p className="text-sm text-muted">No Google Maps places came back for that search — try a broader description.</p>}
      {result.summary && <details className="text-sm"><summary className="cursor-pointer text-muted">Why these were suggested</summary><p className="mt-2 whitespace-pre-wrap text-muted">{result.summary}</p></details>}
      <p className="text-[11px] text-muted">Results from <span translate="no">Google Maps</span>. Not affiliated with or endorsed by BidBro unless marked as a BidBro member.</p>
    </div>
  );
}
