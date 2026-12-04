"use client";
// Homeowner projects saved in this browser (metadata in localStorage, photos and renders in IndexedDB).
// Real user data — nothing is pre-filled. Moves to Supabase when accounts launch.
import { useSyncExternalStore } from "react";
import type { PricingResponse, ProsResponse } from "./schemas";

export type ProjectPhoto = { id: string; name: string; width?: number; height?: number };
export type ProjectRender = { id: string; photoId: string; style: string; prompt: string; createdAt: string };
export type Project = {
  id: string; title: string; category: string; description: string; style?: string; zip?: string; city?: string;
  lengthFt?: number; widthFt?: number; budget?: string; photos: ProjectPhoto[]; renders: ProjectRender[];
  pricing?: PricingResponse; pros?: ProsResponse & { query: string }; createdAt: string; updatedAt: string;
};

const KEY = "bidbro-projects-v1";
const listeners = new Set<() => void>();
let cache: Project[] | null = null;

function read(): Project[] {
  if (cache) return cache;
  try { cache = JSON.parse(localStorage.getItem(KEY) ?? "[]"); } catch { cache = []; }
  return cache!;
}
function write(list: Project[]) {
  cache = list;
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* quota: pricing payloads can be large */ }
  listeners.forEach((l) => l());
}
const EMPTY: Project[] = [];
export function useProjects(): Project[] {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, read, () => EMPTY);
}
export const getProject = (id: string) => read().find((p) => p.id === id);
export function createProject(p: Omit<Project, "id" | "createdAt" | "updatedAt" | "renders">): Project {
  const now = new Date().toISOString();
  const proj: Project = { ...p, id: crypto.randomUUID(), renders: [], createdAt: now, updatedAt: now };
  write([proj, ...read()]);
  return proj;
}
export function updateProject(id: string, patch: Partial<Project> | ((p: Project) => Partial<Project>)) {
  write(read().map((p) => (p.id === id ? { ...p, ...(typeof patch === "function" ? patch(p) : patch), updatedAt: new Date().toISOString() } : p)));
}
export function deleteProject(id: string) { write(read().filter((p) => p.id !== id)); }

export const BUDGETS: [string, string][] = [["under_15k", "Under $15k"], ["15_30k", "$15k–$30k"], ["30_60k", "$30k–$60k"], ["60_100k", "$60k–$100k"], ["100k_plus", "$100k+"]];
export const CATEGORIES: [string, string][] = [["kitchen", "Kitchen"], ["bathroom", "Bathroom"], ["bedroom", "Bedroom"], ["living_room", "Living room"], ["flooring", "Flooring"],
  ["basement", "Basement"], ["exterior", "Exterior"], ["roofing", "Roofing"], ["addition", "Addition"], ["whole_home", "Whole home"], ["other", "Other"]];
export const tierFromBudget = (b?: string): "budget" | "mid" | "premium" => (b === "under_15k" ? "budget" : b === "60_100k" || b === "100k_plus" ? "premium" : "mid");
