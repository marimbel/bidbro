// Fixed-window limiter. Per-instance only — fine for the demo; production should back this with Postgres or Redis
// (see SECURITY.md) because serverless instances do not share memory.
const windows = new Map<string, { start: number; count: number }>();

export function checkRateLimit(key: string, limit: number, windowMs: number, now = Date.now()): boolean {
  const w = windows.get(key);
  if (!w || now - w.start >= windowMs) {
    windows.set(key, { start: now, count: 1 });
    return true;
  }
  if (w.count >= limit) return false;
  w.count++;
  return true;
}
