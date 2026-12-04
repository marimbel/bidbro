import { asset } from "@/lib/asset";
import manifest from "@/lib/real/style-images.json";
import type { DesignStyle } from "@/lib/real/styles";
import { cn } from "@/lib/utils";

const images = manifest as Record<string, { file: string } | undefined>;
export const hasStyleImage = (slug: string) => !!images[slug];

/** Gemini-generated example photo when available; otherwise an honest palette swatch board (not a fake photo). */
export function StyleImage({ style, className, priority }: { style: DesignStyle; className?: string; priority?: boolean }) {
  const img = images[style.slug];
  if (img) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={asset(img.file)} alt={`${style.name} interior — AI-generated example`} loading={priority ? "eager" : "lazy"} className={cn("h-full w-full object-cover", className)} />;
  }
  const [main, ...rest] = style.palette;
  return (
    <div role="img" aria-label={`${style.name} color palette`} className={cn("flex h-full w-full", className)}>
      <div className="relative flex-[3]" style={{ background: main }}>
        <span className="absolute bottom-2 left-2 rounded bg-white/85 px-1.5 py-0.5 text-[10px] font-medium text-ink">Palette · example image pending</span>
      </div>
      <div className="flex flex-[2] flex-col">{rest.map((c, i) => <div key={c + i} className="flex-1" style={{ background: c }} />)}</div>
    </div>
  );
}
