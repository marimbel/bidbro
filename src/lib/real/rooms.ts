// Rooms shown for every style and palette. Images: public/styles/<slug>/<room>.png, public/palettes/<slug>/<room>.png.
export const ROOMS = [
  { slug: "kitchen", label: "Kitchen", prompt: "kitchen with cabinetry, countertops, backsplash and island" },
  { slug: "living-room", label: "Living room", prompt: "living room with sofa, coffee table, rug and lighting" },
  { slug: "bedroom", label: "Bedroom", prompt: "primary bedroom with bed, nightstands, textiles and lighting" },
  { slug: "bathroom", label: "Bathroom", prompt: "bathroom with vanity, tile, shower or tub and fixtures" },
  { slug: "dining-room", label: "Dining room", prompt: "dining room with table, chairs and statement light fixture" },
  { slug: "home-office", label: "Home office", prompt: "home office with desk, chair, shelving and task lighting" },
  { slug: "closet", label: "Walk-in closet", prompt: "walk-in closet with built-in shelving, hanging rods, drawers and a bench" },
] as const;
export type RoomSlug = (typeof ROOMS)[number]["slug"];
export const PALETTE_ROOMS: RoomSlug[] = ["living-room", "kitchen", "bedroom"];
