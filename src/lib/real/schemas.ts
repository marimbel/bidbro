// Shared request/response contracts for the real AI features (validated on both client and server).
import { z } from "zod";

export const VisualizeRequest = z.object({
  image: z.object({ mimeType: z.enum(["image/jpeg", "image/png", "image/webp"]), data: z.string().min(100).max(7_000_000) }), // base64, ~5 MB max
  style: z.string().trim().max(80).optional(),
  roomType: z.string().trim().max(60).optional(),
  instructions: z.string().trim().max(1000).optional(),
});
export type VisualizeRequest = z.infer<typeof VisualizeRequest>;
export type VisualizeResponse = { image: { mimeType: string; data: string }; prompt: string; model: string; watermark: "SynthID" };

export const PricingRequest = z.object({
  description: z.string().trim().min(10, "Describe the project in a sentence or two").max(2000),
  category: z.string().trim().max(40),
  style: z.string().trim().max(80).optional(),
  zip: z.string().regex(/^\d{5}$/, "Enter a 5-digit ZIP code"),
  lengthFt: z.number().positive().max(200).optional(),
  widthFt: z.number().positive().max(200).optional(),
  tier: z.enum(["budget", "mid", "premium"]).default("mid"),
});
export type PricingRequest = z.infer<typeof PricingRequest>;

export const ProductOffer = z.object({
  supplier: z.string().min(1).max(60),
  productName: z.string().min(1).max(200),
  url: z.string().url(),
  price: z.number().nonnegative().max(1_000_000),
  priceUnit: z.string().min(1).max(30),
});
export const MaterialLine = z.object({
  category: z.string().min(1).max(40),
  item: z.string().min(1).max(160),
  spec: z.string().max(300).default(""),
  quantity: z.number().positive().max(100_000),
  unit: z.string().min(1).max(30),
  wastePct: z.number().min(0).max(50).default(0),
  offers: z.array(ProductOffer).max(5).default([]),
  notes: z.string().max(400).default(""),
});
export const PricingModelOutput = z.object({ lines: z.array(MaterialLine).min(1).max(40), assumptions: z.array(z.string().max(300)).max(12).default([]) });
export type MaterialLine = z.infer<typeof MaterialLine>;

export type PricedOffer = z.infer<typeof ProductOffer> & { priceCents: number; trustedDomain: boolean; extendedCents: number };
export type PricedLine = Omit<MaterialLine, "offers"> & { extendedQuantity: number; offers: PricedOffer[]; lowCents: number | null; highCents: number | null };
export type PricingResponse = {
  lines: PricedLine[]; assumptions: string[]; totals: { lowCents: number; highCents: number; linesWithoutPrice: number };
  searchSuggestionsHtml?: string; sources: { title: string; uri: string }[]; asOf: string; model: string;
};

export const ProsRequest = z.object({
  query: z.string().trim().min(2).max(200),
  city: z.string().trim().max(60).optional(),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
});
export type ProsRequest = z.infer<typeof ProsRequest>;
export type MapsPlace = { title: string; uri: string; placeId?: string };
export type ProsResponse = { summary: string; places: MapsPlace[]; widgetToken?: string; model: string };

export const ProspectRequest = z.object({ trade: z.string().trim().min(2).max(60), city: z.string().trim().min(2).max(60) });
export type ProspectResponse = { places: MapsPlace[]; summary: string };

export type TranscribeResponse = { text: string };

export const IntakeRequest = z.object({ transcript: z.string().trim().min(5).max(4000) });
export const IntakeResult = z.object({
  title: z.string().max(120).nullable().default(null),
  category: z.enum(["kitchen", "bathroom", "bedroom", "living_room", "flooring", "basement", "exterior", "roofing", "addition", "whole_home", "other"]).nullable().default(null),
  description: z.string().max(2000).nullable().default(null),
  style: z.string().max(80).nullable().default(null),
  zip: z.string().regex(/^\d{5}$/).nullable().default(null),
  city: z.string().max(60).nullable().default(null),
  lengthFt: z.number().positive().max(200).nullable().default(null),
  widthFt: z.number().positive().max(200).nullable().default(null),
  budget: z.enum(["under_15k", "15_30k", "30_60k", "60_100k", "100k_plus"]).nullable().default(null),
});
export type IntakeResult = z.infer<typeof IntakeResult>;
