import { asset } from "@/lib/asset";
import manifest from "@/lib/real/style-images.json";
import type { DesignStyle } from "@/lib/real/styles";
import type { Palette } from "@/lib/real/palettes";
import { cn } from "@/lib/utils";

type Manifest = { styles: Record<string, Record<string, string>>; palettes: Record<string, Record<string, string>> };
const M = manifest as Manifest;
const COVER_ORDER = ["living-room", "kitchen", "bedroom", "dining-room", "bathroom", "home-office", "closet"];

export const styleImages = (slug: string) => M.styles?.[slug] ?? {};
export const paletteImages = (slug: string) => M.palettes?.[slug] ?? {};
export const hasStyleImage = (slug: string) => Object.keys(styleImages(slug)).length > 0;
const cover = (imgs: Record<string, string>) => COVER_ORDER.map((r) => imgs[r]).find(Boolean);

/** Honest stand-in until generated photos exist: the palette itself, labeled as pending. */
export function SwatchBoard({ colors, label, className }: { colors: string[]; label: string; className?: string }) {
  const [main, ...rest] = colors;
  return (
    <div role="img" aria-label={label} className={cn("flex h-full w-full", className)}>
      <div className="relative flex-[3]" style={{ background: main }}>
        <span className="absolute bottom-2 left-2 rounded bg-white/90 px-1.5 py-0.5 text-[10px] font-medium text-[#202c39]">{label}</span>
      </div>
      <div className="flex flex-[2] flex-col">{rest.map((c, i) => <div key={c + i} className="flex-1" style={{ background: c }} />)}</div>
    </div>
  );
}

function Img({ src, alt, className, priority }: { src: string; alt: string; className?: string; priority?: boolean }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={asset(src)} alt={alt} loading={priority ? "eager" : "lazy"} className={cn("h-full w-full object-cover", className)} />;
}

export function StyleImage({ style, room, className, priority }: { style: DesignStyle; room?: string; className?: string; priority?: boolean }) {
  const imgs = styleImages(style.slug);
  const src = room ? imgs[room] : cover(imgs);
  if (src) return <Img src={src} alt={`${style.name} ${room?.replace("-", " ") ?? "interior"} — AI-generated example`} className={className} priority={priority} />;
  return <SwatchBoard colors={style.palette} label={`${style.name} palette · photo pending`} className={className} />;
}

export function PaletteImage({ palette, room, className, priority }: { palette: Palette; room?: string; className?: string; priority?: boolean }) {
  const imgs = paletteImages(palette.slug);
  const src = room ? imgs[room] : cover(imgs);
  if (src) return <Img src={src} alt={`${palette.name} palette in a ${room?.replace("-", " ") ?? "room"} — AI-generated example`} className={className} priority={priority} />;
  return <SwatchBoard colors={palette.colors.map((c) => c.hex)} label={`${palette.name} · photo pending`} className={className} />;
}
