// Crawl the static export (out/) and fail on internal links/assets that don't resolve.
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join, dirname, posix } from "node:path";

const OUT = process.argv[2] ?? "out";
const BASE = process.env.PAGES_BASE_PATH ?? "/bidbro";
const files = [];
const walk = (d) => readdirSync(d).forEach((f) => { const p = join(d, f); statSync(p).isDirectory() ? walk(p) : p.endsWith(".html") && files.push(p); });
walk(OUT);

const exists = (urlPath) => {
  let p = urlPath.split(/[?#]/)[0];
  if (BASE && p.startsWith(BASE)) p = p.slice(BASE.length) || "/";
  p = decodeURIComponent(p);
  const f = join(OUT, p);
  return existsSync(f) && statSync(f).isFile() || existsSync(join(f, "index.html")) || existsSync(f + ".html");
};

const bad = new Map();
for (const file of files) {
  const html = readFileSync(file, "utf8");
  const pageUrl = "/" + posix.relative(OUT, file).replace(/index\.html$/, "");
  for (const [, attr, url] of html.matchAll(/\s(href|src)="([^"]+)"/g)) {
    if (/^(https?:|mailto:|tel:|data:|blob:|#|javascript:)/.test(url) || url.startsWith("//")) continue;
    const abs = url.startsWith("/") ? url : posix.join(BASE + dirname(pageUrl + "x"), url);
    if (BASE && !abs.startsWith(BASE)) { (bad.get(file) ?? bad.set(file, []).get(file)).push(`${attr}=${url} (missing base path)`); continue; }
    if (!exists(abs)) (bad.get(file) ?? bad.set(file, []).get(file)).push(`${attr}=${url}`);
  }
}
if (bad.size) {
  for (const [f, l] of bad) console.error(`✗ ${f}\n   ${[...new Set(l)].join("\n   ")}`);
  console.error(`\n${[...bad.values()].flat().length} broken internal link(s).`); process.exit(1);
}
console.log(`✓ ${files.length} pages, all internal links resolve.`);
