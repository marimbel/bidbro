// Shared Grounding-with-Google-Maps helpers (server only).
import "server-only";
import type { MapsPlace } from "@/lib/real/schemas";
import { MODELS, generateContent, type GroundingMetadata } from "./gemini";

export function mapsPlaces(g?: GroundingMetadata): MapsPlace[] {
  const seen = new Set<string>();
  return (g?.groundingChunks ?? []).flatMap((c) => {
    const m = c.maps;
    if (!m?.uri || !m.title) return [];
    const key = m.placeId ?? m.uri;
    if (seen.has(key)) return [];
    seen.add(key);
    return [{ title: m.title, uri: m.uri, placeId: m.placeId }];
  });
}

export async function runMapsSearch(prompt: string, lat: number, lng: number, max = 1200) {
  const out = await generateContent({ model: MODELS.text(), parts: [{ text: prompt }], tools: [{ googleMaps: { enableWidget: true } }],
    toolConfig: { retrievalConfig: { latLng: { latitude: lat, longitude: lng } } }, maxOutputTokens: max, timeoutMs: 55_000 });
  return { summary: out.text, places: mapsPlaces(out.grounding), widgetToken: out.grounding?.googleMapsWidgetContextToken };
}

