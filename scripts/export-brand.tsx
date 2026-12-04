// Exports static brand SVGs from the React source of truth: npx tsx scripts/export-brand.tsx
import { writeFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { Bro, BroAppIcon } from "../src/components/brand/bro";

const files: Record<string, React.ReactElement> = {
  "bro-full.svg": <Bro variant="full" />,
  "bro-head.svg": <Bro variant="head" />,
  "bro-full-mono.svg": <Bro variant="full" mono style={{ color: "#202C39" }} />,
  "bro-head-mono.svg": <Bro variant="head" mono style={{ color: "#202C39" }} />,
  "bro-success.svg": <Bro variant="full" mood="happy" />,
  "bro-loading.svg": <Bro variant="head" mood="thinking" />,
  "bro-empty.svg": <Bro variant="full" mood="neutral" />,
  "ask-bro-avatar.svg": <Bro variant="head" mood="happy" />,
  "app-icon.svg": <BroAppIcon size={512} />,
};
for (const [name, el] of Object.entries(files)) {
  writeFileSync(`public/brand/${name}`, renderToStaticMarkup(el).replace("<svg", '<svg xmlns:xlink="http://www.w3.org/1999/xlink"'));
}
console.log("exported", Object.keys(files).length, "brand files");
