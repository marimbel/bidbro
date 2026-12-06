"use client";
import { useEffect, useState } from "react";
import type { BroLook } from "@/components/brand/bro";

export const THEMES = [
  { key: "slate", label: "Slate", note: "The original: calm slate blue, gold accent, Geist type." },
  { key: "terracotta", label: "Terracotta", note: "Warm clay and sand, rounded corners, serif headlines." },
  { key: "forest", label: "Forest", note: "Deep green and brass, crisp square corners." },
  { key: "midnight", label: "Midnight", note: "Dark mode: charcoal surfaces with soft blue." },
  { key: "blueprint", label: "Blueprint", note: "Navy and safety orange, monospace headings, drafting feel." },
] as const;
export type ThemeKey = (typeof THEMES)[number]["key"];
export const HERO_LAYOUTS = [
  { key: "split", label: "Split", note: "Headline left, mascot right." },
  { key: "centered", label: "Centered", note: "Big centered headline with the mascot above." },
  { key: "photo", label: "Photo-led", note: "Style photos as the backdrop, headline on a card." },
] as const;
export type HeroLayout = (typeof HERO_LAYOUTS)[number]["key"];

const KEYS = { theme: "bidbro-theme", hero: "bidbro-hero", bro: "bidbro-bro" } as const;
const read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k: string, v: string | null) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch {} };

export function applyTheme(t: ThemeKey) {
  if (t === "slate") delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = t;
}

/** Site-wide look chosen in the Design lab (per browser). */
export function useDesignPrefs() {
  const [prefs, setPrefs] = useState<{ theme: ThemeKey; hero: HeroLayout; bro: BroLook }>({ theme: "slate", hero: "split", bro: "classic" });
  useEffect(() => {
    setPrefs({ theme: (read(KEYS.theme) as ThemeKey) || "slate", hero: (read(KEYS.hero) as HeroLayout) || "split", bro: (read(KEYS.bro) as BroLook) || "classic" });
  }, []);
  const save = (next: Partial<typeof prefs>) => {
    const p = { ...prefs, ...next }; setPrefs(p);
    write(KEYS.theme, p.theme === "slate" ? null : p.theme); write(KEYS.hero, p.hero === "split" ? null : p.hero); write(KEYS.bro, p.bro === "classic" ? null : p.bro);
    applyTheme(p.theme);
  };
  return { prefs, save };
}
