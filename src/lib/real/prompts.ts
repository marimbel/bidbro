// Prompt builders (pure, unit-tested).
export function buildVisualizePrompt(r: { style?: string; roomType?: string; instructions?: string }) {
  return [
    `Redesign this ${r.roomType || "room"} photo${r.style ? ` in a ${r.style} interior style` : ""}.`,
    "Keep the same camera angle, room dimensions, walls, windows, doors and ceiling height so the result is a realistic renovation of THIS space.",
    "Change finishes, cabinetry, surfaces, lighting, fixtures, furniture and decor to match the style. Photorealistic, natural daylight, no text, no people, no logos or brand names.",
    r.instructions ? `Homeowner's requests: ${r.instructions}` : "",
  ].filter(Boolean).join(" ");
}

