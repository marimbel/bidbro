import { describe, expect, it } from "vitest";
import { PALETTES, paletteBySlug } from "@/lib/real/palettes";
import { ROOMS, PALETTE_ROOMS } from "@/lib/real/rooms";
import { styleBySlug } from "@/lib/real/styles";

describe("palettes and rooms", () => {
  it("has 16 unique palettes of 5 valid colors linked to real styles", () => {
    expect(PALETTES).toHaveLength(16);
    expect(new Set(PALETTES.map((p) => p.slug)).size).toBe(16);
    for (const p of PALETTES) {
      expect(p.colors).toHaveLength(5);
      p.colors.forEach((c) => expect(c.hex).toMatch(/^#[0-9A-Fa-f]{6}$/));
      p.styles.forEach((s) => expect(styleBySlug(s), `${p.slug} → ${s}`).toBeTruthy());
    }
    expect(paletteBySlug("sage-and-clay")?.name).toBeTruthy();
    expect(paletteBySlug("nope")).toBeUndefined();
  });
  it("palette rooms are a subset of rooms", () => {
    expect(ROOMS.map((r) => r.slug)).toEqual(expect.arrayContaining(["kitchen", "living-room", "bedroom", "home-office", "closet"]));
    PALETTE_ROOMS.forEach((r) => expect(ROOMS.some((x) => x.slug === r)).toBe(true));
  });
});
