"use client";
/** Google Search Suggestions chip, which must be shown with search-grounded results. Rendered isolated in a sandboxed frame. */
export function SearchSuggestions({ html }: { html?: string }) {
  if (!html) return null;
  return (
    <div>
      <p className="mb-1 text-xs text-muted">Search suggestions from Google</p>
      <iframe title="Google Search suggestions" srcDoc={html} sandbox="allow-popups allow-popups-to-escape-sandbox" className="h-16 w-full rounded-bb border border-line bg-white" />
    </div>
  );
}
