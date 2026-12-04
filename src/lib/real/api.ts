// Browser client for the BidBro API. On GitHub Pages the API lives on Cloud Run (NEXT_PUBLIC_API_BASE);
// when the app itself runs on Cloud Run it's same-origin.
export const API_BASE = (process.env.NEXT_PUBLIC_API_BASE ?? "").replace(/\/$/, "");
export const apiConfigured = () => !!API_BASE || process.env.NEXT_PUBLIC_STATIC_EXPORT !== "1";

export class ApiError extends Error { constructor(message: string, public status: number) { super(message); } }

export async function api<T>(path: string, init: { json?: unknown; form?: FormData; method?: string; headers?: Record<string, string> } = {}): Promise<T> {
  if (!apiConfigured()) throw new ApiError("The AI server isn't connected yet. (Site owner: deploy to Cloud Run and set API_BASE_URL.)", 503);
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/${path}`, {
      method: init.method ?? (init.json || init.form ? "POST" : "GET"),
      headers: { ...(init.json ? { "content-type": "application/json" } : {}), ...init.headers },
      body: init.json ? JSON.stringify(init.json) : init.form,
    });
  } catch {
    throw new ApiError("Couldn't reach the BidBro server. Check your connection and try again.", 0);
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(body.error ?? `Request failed (${res.status})`, res.status);
  return body as T;
}
