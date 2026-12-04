// Prefixes public-folder paths with the deployment base path (e.g. "/bidbro" on GitHub Pages).
// next/link and the router add basePath automatically; plain asset URLs do not.
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
export const IS_STATIC = process.env.NEXT_PUBLIC_STATIC_EXPORT === "1";

export function asset(path: string): string {
  if (!path.startsWith("/") || path.startsWith("//")) return path; // data:, blob:, https:, relative
  if (BASE_PATH && (path === BASE_PATH || path.startsWith(BASE_PATH + "/"))) return path;
  return BASE_PATH + path;
}
