// Curated color palettes for the palette explorer. Color names are descriptive (not paint brand codes).
export type PaletteColor = { hex: string; name: string; role: string };
export type Palette = { slug: string; name: string; mood: string; description: string; colors: PaletteColor[]; styles: string[]; temperature: "warm" | "cool" | "neutral" };
const c = (hex: string, name: string, role: string): PaletteColor => ({ hex, name, role });

export const PALETTES: Palette[] = [
  { slug: "warm-neutrals", name: "Warm Neutrals", mood: "Calm, cozy, timeless", temperature: "warm", description: "Oatmeal walls, sandy textiles and walnut wood grounded by soft charcoal. Easy to live with and great for resale.",
    colors: [c("#EDE6DA", "Oatmeal", "Walls"), c("#D8C9B2", "Sand", "Textiles"), c("#A89176", "Taupe", "Upholstery"), c("#6E5038", "Walnut", "Wood"), c("#3B3833", "Soft charcoal", "Accents")], styles: ["japandi", "organic-modern", "transitional"] },
  { slug: "sage-and-clay", name: "Sage & Clay", mood: "Earthy, restorative", temperature: "warm", description: "Muted sage cabinetry with clay and terracotta accents and creamy plaster walls — nature-inspired without being loud.",
    colors: [c("#F1ECE2", "Cream plaster", "Walls"), c("#B6BFA2", "Sage", "Cabinetry"), c("#7E8B68", "Olive leaf", "Accents"), c("#C98A63", "Clay", "Tile"), c("#8C5A3C", "Terracotta", "Pottery")], styles: ["biophilic", "cottagecore", "wabi-sabi"] },
  { slug: "coastal-blues", name: "Coastal Blues", mood: "Airy, relaxed", temperature: "cool", description: "Crisp white, driftwood and a range of sea-glass to navy blues. Light-filled and breezy.",
    colors: [c("#FFFFFF", "Crisp white", "Walls"), c("#E6DED0", "Driftwood", "Floors"), c("#B9CFDB", "Sea glass", "Textiles"), c("#5E8BAA", "Harbor blue", "Accents"), c("#24435E", "Navy", "Anchor")], styles: ["coastal", "transitional", "scandinavian"] },
  { slug: "moody-jewel", name: "Moody Jewel Tones", mood: "Dramatic, luxe", temperature: "cool", description: "Deep emerald and sapphire with plum velvet and polished brass. Best in dining rooms, dens and powder rooms.",
    colors: [c("#0F4C3A", "Emerald", "Walls"), c("#1F3A68", "Sapphire", "Cabinetry"), c("#5B2A4A", "Plum", "Velvet"), c("#C9A14A", "Brass", "Metal"), c("#1A1A1A", "Ink", "Contrast")], styles: ["art-deco", "maximalist", "hollywood-regency"] },
  { slug: "terracotta-sunset", name: "Terracotta Sunset", mood: "Warm, sun-baked", temperature: "warm", description: "Burnt orange, rust and ochre over warm plaster — Mediterranean and Southwestern warmth.",
    colors: [c("#F2E3CF", "Warm plaster", "Walls"), c("#E0A46A", "Ochre", "Textiles"), c("#C4693F", "Terracotta", "Tile"), c("#9A4228", "Rust", "Accents"), c("#4E3B2E", "Umber", "Wood")], styles: ["mediterranean", "southwestern", "boho-eclectic"] },
  { slug: "black-and-white", name: "Black & White Classic", mood: "Graphic, crisp", temperature: "neutral", description: "High-contrast white and black with warm oak to soften. Clean and architectural.",
    colors: [c("#FAFAF8", "Bright white", "Walls"), c("#E2E0DB", "Pale stone", "Counters"), c("#B8946A", "Warm oak", "Wood"), c("#4A4A48", "Graphite", "Hardware"), c("#121212", "Black", "Cabinetry")], styles: ["modern-minimalist", "modern-farmhouse", "bauhaus"] },
  { slug: "forest-and-brass", name: "Forest & Brass", mood: "Grounded, rich", temperature: "warm", description: "Deep forest green paired with aged brass, cognac leather and warm wood.",
    colors: [c("#EFE9DD", "Linen", "Walls"), c("#2F4A3A", "Forest", "Cabinetry"), c("#5E7A57", "Moss", "Textiles"), c("#B08A4A", "Aged brass", "Metal"), c("#7A4A2B", "Cognac", "Leather")], styles: ["craftsman", "traditional", "victorian"] },
  { slug: "blush-and-bone", name: "Blush & Bone", mood: "Soft, romantic", temperature: "warm", description: "Bone white, dusty blush and mushroom with a touch of matte gold. Gentle and sophisticated.",
    colors: [c("#F5EFE7", "Bone", "Walls"), c("#E8C9C1", "Dusty blush", "Textiles"), c("#C9B3A3", "Mushroom", "Upholstery"), c("#D2B072", "Matte gold", "Metal"), c("#6D5A55", "Cocoa", "Accents")], styles: ["french-provincial", "hollywood-regency", "cottagecore"] },
  { slug: "desert-sand", name: "Desert Sand", mood: "Sunny, minimal", temperature: "warm", description: "Layered sand and camel tones with sun-bleached wood and soft terracotta.",
    colors: [c("#F3E9DA", "Sandstone", "Walls"), c("#E3CDAA", "Dune", "Textiles"), c("#C7A27A", "Camel", "Leather"), c("#B87B5B", "Adobe", "Accents"), c("#5C4A3A", "Mesquite", "Wood")], styles: ["southwestern", "organic-modern", "wabi-sabi"] },
  { slug: "navy-and-cognac", name: "Navy & Cognac", mood: "Tailored, classic", temperature: "cool", description: "Deep navy cabinetry or walls with cognac leather, brass and crisp white trim.",
    colors: [c("#F7F6F2", "Trim white", "Trim"), c("#C9CED3", "Fog", "Walls"), c("#273A56", "Navy", "Cabinetry"), c("#9C5B34", "Cognac", "Leather"), c("#BF9B5A", "Brass", "Metal")], styles: ["transitional", "traditional", "coastal"] },
  { slug: "soft-greige", name: "Soft Greige", mood: "Quiet, versatile", temperature: "neutral", description: "Greige walls, stone and light oak with soft black details. The safest backdrop for any furniture.",
    colors: [c("#EEEBE6", "Greige", "Walls"), c("#D6D0C7", "Stone", "Counters"), c("#BFA68A", "Light oak", "Wood"), c("#8F8A84", "Pewter", "Textiles"), c("#2E2D2B", "Soft black", "Details")], styles: ["transitional", "scandinavian", "modern-minimalist"] },
  { slug: "olive-and-ochre", name: "Olive & Ochre", mood: "Retro, warm", temperature: "warm", description: "Olive, mustard ochre and teak — a nod to the 1960s, balanced with cream.",
    colors: [c("#F1EAD9", "Cream", "Walls"), c("#D9A441", "Mustard", "Accents"), c("#7C7A3E", "Olive", "Upholstery"), c("#9B5E2E", "Teak", "Wood"), c("#3E4E48", "Pine shadow", "Contrast")], styles: ["mid-century-modern", "boho-eclectic", "craftsman"] },
  { slug: "charcoal-and-oak", name: "Charcoal & Oak", mood: "Modern, warm-industrial", temperature: "neutral", description: "Charcoal walls or cabinets with natural oak, concrete grey and blackened steel.",
    colors: [c("#D9D6D1", "Concrete", "Floors"), c("#A8A39C", "Smoke", "Textiles"), c("#C4A27C", "Natural oak", "Wood"), c("#3C3C3B", "Charcoal", "Walls"), c("#1E1E1E", "Blackened steel", "Metal")], styles: ["industrial", "brutalist", "modern-minimalist"] },
  { slug: "lavender-fields", name: "Lavender Fields", mood: "Fresh, gentle", temperature: "cool", description: "Pale lavender and lilac with sage and white — Provençal and fresh.",
    colors: [c("#F7F5F8", "Lily white", "Walls"), c("#D8CFE3", "Lilac", "Textiles"), c("#A99BC3", "Lavender", "Accents"), c("#A4B39A", "Sage", "Plants"), c("#5A5068", "Twilight", "Contrast")], styles: ["french-country", "cottagecore", "french-provincial"] },
  { slug: "deep-teal-and-copper", name: "Deep Teal & Copper", mood: "Bold, warm metallic", temperature: "cool", description: "Saturated teal with copper, warm wood and cream. Striking in kitchens and bathrooms.",
    colors: [c("#F4EFE6", "Cream", "Walls"), c("#2A6F73", "Teal", "Cabinetry"), c("#174447", "Deep teal", "Accents"), c("#B87333", "Copper", "Metal"), c("#7A5235", "Chestnut", "Wood")], styles: ["art-deco", "industrial", "maximalist"] },
  { slug: "memphis-brights", name: "Pop Brights", mood: "Playful, energetic", temperature: "warm", description: "Candy pink, aqua and sunflower against black and white — joyful and graphic.",
    colors: [c("#FFFFFF", "White", "Walls"), c("#F25C9A", "Candy pink", "Accents"), c("#2EC4B6", "Aqua", "Accents"), c("#FFD23F", "Sunflower", "Accents"), c("#1A1A1A", "Black", "Pattern")], styles: ["memphis", "maximalist", "boho-eclectic"] },
];
export const paletteBySlug = (slug: string) => PALETTES.find((p) => p.slug === slug);
