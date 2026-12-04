// Demo session id: a random value in a cookie (read by the server API in Vercel mode) mirrored to localStorage.
const COOKIE = "bb_demo";
const MAX_AGE = 60 * 60 * 24;

export function getDemoSession(): string | null {
  if (typeof document === "undefined") return null;
  const m = document.cookie.match(/(?:^|; )bb_demo=([^;]+)/);
  return m ? decodeURIComponent(m[1]) : null;
}

export function ensureDemoSession(persona: string): string {
  let id = getDemoSession();
  if (!id) id = crypto.randomUUID();
  const secure = location.protocol === "https:" ? "; secure" : "";
  document.cookie = `${COOKIE}=${id}; path=/; max-age=${MAX_AGE}; samesite=lax${secure}`;
  document.cookie = `bb_persona=${persona}; path=/; max-age=${MAX_AGE}; samesite=lax${secure}`;
  return id;
}
