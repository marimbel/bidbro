/**
 * Bro — BidBro's original retro robot-builder mascot (temporary in-house artwork).
 * Original design: gold hard hat with antenna bulb, swept black forelock, hex-bolt ears,
 * wink, muted-blue overalls with pocket protector, hammer + thumbs-up.
 * Replace with final commissioned artwork in /public/brand (see docs/BRAND.md); keep the same viewBoxes.
 */
import type { SVGProps } from "react";

export type BroMood = "wink" | "happy" | "thinking" | "neutral";
export type BroVariant = "full" | "head";

type Palette = { outline: string; skin: string; hat: string; hatShade: string; hatStripe: string; hair: string; overalls: string; overallsDark: string; shirt: string; steel: string; wood: string; boot: string; cheek: string; bulb: string; light: string; eyeWhite: string; pencilRed: string };

const COLOR: Palette = {
  outline: "#202C39", skin: "#F3D2B3", hat: "#E8B65D", hatShade: "#D39B3F", hatStripe: "#F4D08F", hair: "#202C39",
  overalls: "#64849D", overallsDark: "#4C6880", shirt: "#F6F7F9", steel: "#9AA8B6", wood: "#A8743F", boot: "#6B4F36",
  cheek: "#EDA58C", bulb: "#DCE7EF", light: "#DCE7EF", eyeWhite: "#FFFFFF", pencilRed: "#C8664E",
};
const MONO: Palette = Object.fromEntries(Object.keys(COLOR).map((k) => [k, "#FFFFFF"])) as Palette;
MONO.outline = "currentColor"; MONO.hair = "currentColor";

/** Alternate looks for the same character (colors + accessories). */
export type BroLook = "classic" | "hivis" | "designer" | "blueprint" | "terracotta" | "forest" | "night";
type Accessories = { hat: boolean; glasses: boolean; vest: boolean };
const LOOKS: Record<BroLook, { label: string; c: Palette; acc: Accessories }> = {
  classic: { label: "Classic", c: COLOR, acc: { hat: true, glasses: false, vest: false } },
  hivis: { label: "Hi-Vis", c: { ...COLOR, hat: "#F4F4F1", hatShade: "#D6D6D1", hatStripe: "#FFFFFF", overalls: "#F2802B", overallsDark: "#3B4652", light: "#F7F7F2" }, acc: { hat: true, glasses: false, vest: true } },
  designer: { label: "Designer", c: { ...COLOR, overalls: "#7E8B68", overallsDark: "#4A4F45", shirt: "#F3EEE4", light: "#EDE6D8" }, acc: { hat: false, glasses: true, vest: false } },
  blueprint: { label: "Blueprint", c: Object.fromEntries(Object.keys(COLOR).map((k) => [k, "#1D3557"])) as Palette, acc: { hat: true, glasses: false, vest: false } },
  terracotta: { label: "Terracotta", c: { ...COLOR, hat: "#C4693F", hatShade: "#9A4A2E", hatStripe: "#E0A46A", overalls: "#A88B6A", overallsDark: "#6E5038", light: "#F2E3CF", bulb: "#F2E3CF" }, acc: { hat: true, glasses: false, vest: false } },
  forest: { label: "Forest", c: { ...COLOR, hat: "#C9A14A", hatShade: "#A8823A", hatStripe: "#E6C77E", overalls: "#2F4A3A", overallsDark: "#1E3027", light: "#DFE8DA", bulb: "#DFE8DA" }, acc: { hat: true, glasses: false, vest: false } },
  night: { label: "Night (dark backgrounds)", c: { ...COLOR, outline: "#0B1016", bulb: "#F4D08F" }, acc: { hat: true, glasses: false, vest: false } },
};
LOOKS.blueprint.c.outline = "#E3EEF6"; LOOKS.blueprint.c.eyeWhite = "#E3EEF6"; LOOKS.blueprint.c.hair = "#E3EEF6"; LOOKS.blueprint.c.cheek = "#1D3557";
export const BRO_LOOKS = (Object.keys(LOOKS) as BroLook[]).map((k) => ({ key: k, label: LOOKS[k].label }));

const VIEWBOX: Record<BroVariant, string> = { full: "0 0 280 340", head: "50 12 160 186" };

function Eyes({ mood, c }: { mood: BroMood; c: Palette }) {
  const brows = <g fill="none" stroke={c.outline} strokeWidth={5} strokeLinecap="round">
    <path d="M97 121 Q109 114 121 120" /><path d="M141 121 Q153 114 165 120" /></g>;
  const openEye = (cx: number, look = 0) => (
    <g>
      <ellipse cx={cx} cy={141} rx={11} ry={14} fill={c.eyeWhite} stroke={c.outline} strokeWidth={4} />
      <ellipse cx={cx + 2} cy={144 + look} rx={6} ry={8} fill={c.outline} />
      <circle cx={cx + 4.5} cy={139 + look} r={2.4} fill={c.eyeWhite} />
    </g>
  );
  if (mood === "happy") {
    return <g>{brows}<g fill="none" stroke={c.outline} strokeWidth={5.5} strokeLinecap="round"><path d="M98 145 Q109 132 120 145" /><path d="M142 145 Q153 132 164 145" /></g></g>;
  }
  if (mood === "wink") {
    return <g>{brows}{openEye(109)}<path d="M141 143 Q153 133 165 143" fill="none" stroke={c.outline} strokeWidth={5.5} strokeLinecap="round" /></g>;
  }
  return <g>{brows}{openEye(109, mood === "thinking" ? -5 : 0)}{openEye(153, mood === "thinking" ? -5 : 0)}</g>;
}

function Mouth({ mood, c }: { mood: BroMood; c: Palette }) {
  if (mood === "thinking") return <ellipse cx={133} cy={166} rx={6} ry={5} fill={c.outline} />;
  if (mood === "neutral") return <path d="M118 164 Q133 170 148 163" fill="none" stroke={c.outline} strokeWidth={5} strokeLinecap="round" />;
  return (
    <g>
      <path d="M113 157 Q133 183 155 155 Q134 164 113 157 Z" fill={c.outline} stroke={c.outline} strokeWidth={4} strokeLinejoin="round" />
      <path d="M121 160 Q133 163 146 159 L145 163 Q133 166 122 164 Z" fill={c.eyeWhite} />
    </g>
  );
}

function Head({ mood, c, animated, acc = LOOKS.classic.acc }: { mood: BroMood; c: Palette; animated?: boolean; acc?: Accessories }) {
  const o = { stroke: c.outline, strokeWidth: 5, strokeLinejoin: "round" as const };
  return (
    <g>
      {/* hex-bolt ears */}
      {[68, 192].map((x) => (
        <g key={x}>
          <polygon points={`${x - 10},140 ${x - 5},131 ${x + 5},131 ${x + 10},140 ${x + 5},149 ${x - 5},149`} fill={c.overalls} {...o} />
          <circle cx={x} cy={140} r={3.5} fill={c.outline} />
        </g>
      ))}
      <circle cx={130} cy={128} r={60} fill={c.skin} {...o} />
      {/* signature swept forelock + side tuft */}
      <path d="M74 112 C62 134 74 160 98 150 C88 146 84 134 92 124 C96 136 104 140 112 138 C104 130 104 120 110 112 Z" fill={c.hair} {...o} />
      <path d="M186 112 C196 128 192 148 178 150 C182 140 182 126 174 116 Z" fill={c.hair} {...o} />
      <circle cx={100} cy={160} r={6.5} fill={c.cheek} opacity={0.75} />
      <circle cx={163} cy={159} r={6.5} fill={c.cheek} opacity={0.75} />
      <Eyes mood={mood} c={c} />
      <Mouth mood={mood} c={c} />
      {acc.glasses && (
        <g fill="none" stroke={c.outline} strokeWidth={4}>
          <circle cx={109} cy={141} r={17} /><circle cx={153} cy={141} r={17} /><path d="M126 139 Q131 135 136 139" /><path d="M92 137 L72 132 M170 137 L190 132" />
        </g>
      )}
      {acc.hat ? (<>
        {/* hard hat with antenna */}
        <line x1={130} y1={46} x2={130} y2={26} stroke={c.outline} strokeWidth={5} strokeLinecap="round" />
        <circle cx={130} cy={21} r={7} fill={c.bulb} {...o} className={animated ? "bro-pulse" : undefined} />
        <path d="M72 108 C72 62 99 44 130 44 C161 44 188 62 188 108 Z" fill={c.hat} {...o} />
        <path d="M123 47 Q130 45 137 47 L137 104 L123 104 Z" fill={c.hatStripe} stroke={c.outline} strokeWidth={4} strokeLinejoin="round" />
        <rect x={58} y={102} width={144} height={16} rx={8} fill={c.hatShade} {...o} />
      </>) : (<>
        {/* hat off: full swept hair, antenna on the head, pencil behind the ear */}
        <line x1={130} y1={70} x2={130} y2={48} stroke={c.outline} strokeWidth={5} strokeLinecap="round" />
        <circle cx={130} cy={43} r={7} fill={c.bulb} {...o} className={animated ? "bro-pulse" : undefined} />
        <path d="M70 124 C62 86 90 64 130 66 C168 66 198 86 190 124 C178 104 160 96 138 98 C150 90 150 80 142 76 C134 92 108 98 84 104 C78 110 74 116 70 124 Z" fill={c.hair} {...o} />
        <g transform="rotate(-35 196 112)"><rect x={186} y={106} width={34} height={7} rx={2} fill={c.hat} stroke={c.outline} strokeWidth={3} /><path d="M220 106 l8 3.5 -8 3.5 Z" fill={c.skin} stroke={c.outline} strokeWidth={2.5} strokeLinejoin="round" /></g>
      </>)}
    </g>
  );
}

function Body({ c, acc = LOOKS.classic.acc }: { c: Palette; acc?: Accessories }) {
  const o = { stroke: c.outline, strokeWidth: 5, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  return (
    <g>
      {/* legs + boots */}
      <path d="M98 268 h28 v42 h-28 Z" fill={c.overallsDark} {...o} />
      <path d="M134 268 h28 v42 h-28 Z" fill={c.overallsDark} {...o} />
      <rect x={88} y={304} width={42} height={18} rx={9} fill={c.boot} {...o} />
      <rect x={130} y={304} width={42} height={18} rx={9} fill={c.boot} {...o} />
      {/* raised arm (thumbs up) — drawn behind torso */}
      <path d="M92 204 L58 170" stroke={c.outline} strokeWidth={30} strokeLinecap="round" />
      <path d="M92 204 L58 170" stroke={c.shirt} strokeWidth={21} strokeLinecap="round" />
      <rect x={32} y={146} width={36} height={30} rx={11} fill={c.skin} {...o} />
      <path d="M40 150 C36 136 40 126 48 126 C55 126 56 136 54 150" fill={c.skin} {...o} />
      <path d="M40 158 h18 M40 166 h18" stroke={c.outline} strokeWidth={3} strokeLinecap="round" />
      {/* lowered arm */}
      <path d="M170 204 L196 246" stroke={c.outline} strokeWidth={30} strokeLinecap="round" />
      <path d="M170 204 L196 246" stroke={c.shirt} strokeWidth={21} strokeLinecap="round" />
      {/* torso */}
      <rect x={84} y={184} width={92} height={92} rx={22} fill={c.shirt} {...o} />
      <rect x={118} y={174} width={24} height={14} rx={3} fill={c.overalls} {...o} />
      {/* overalls bib + straps */}
      <path d="M96 212 L92 188" stroke={c.overalls} strokeWidth={10} strokeLinecap="round" />
      <path d="M164 212 L168 188" stroke={c.overalls} strokeWidth={10} strokeLinecap="round" />
      <path d="M94 214 h72 v52 a12 12 0 0 1 -12 12 h-48 a12 12 0 0 1 -12 -12 Z" fill={c.overalls} {...o} />
      <circle cx={103} cy={222} r={4.5} fill={c.hat} stroke={c.outline} strokeWidth={3} />
      <circle cx={157} cy={222} r={4.5} fill={c.hat} stroke={c.outline} strokeWidth={3} />
      {acc.vest && <g stroke={c.light} strokeWidth={6} strokeLinecap="round"><path d="M98 238 H162" /><path d="M98 256 H162" /><path d="M93 196 L97 214" /><path d="M167 196 L163 214" /></g>}
      {/* pocket protector with pencils + ruler */}
      <rect x={138} y={219} width={4.5} height={16} rx={1} fill={c.hat} stroke={c.outline} strokeWidth={2.5} />
      <rect x={145} y={216} width={4.5} height={19} rx={1} fill={c.pencilRed} stroke={c.outline} strokeWidth={2.5} />
      <rect x={152} y={221} width={4} height={14} fill={c.light} stroke={c.outline} strokeWidth={2.5} />
      <rect x={134} y={230} width={26} height={24} rx={4} fill={c.light} stroke={c.outline} strokeWidth={4} />
      {/* tape measure on hip */}
      <rect x={168} y={252} width={20} height={18} rx={5} fill={c.hat} stroke={c.outline} strokeWidth={4} />
      <circle cx={178} cy={261} r={3.5} fill={c.outline} />
      {/* hammer */}
      <path d="M196 262 L232 194" stroke={c.outline} strokeWidth={13} strokeLinecap="round" />
      <path d="M196 262 L232 194" stroke={c.wood} strokeWidth={6} strokeLinecap="round" />
      <g transform="rotate(-28 234 188)">
        <rect x={214} y={179} width={42} height={17} rx={3} fill={c.steel} {...o} />
        <path d="M256 181 l8 -5 v24 l-8 -5 Z" fill={c.steel} {...o} />
      </g>
      <circle cx={198} cy={252} r={13} fill={c.skin} {...o} />
    </g>
  );
}

export function Bro({ variant = "full", mood = "wink", mono = false, animated = false, look = "classic", title = "Bro, the BidBro mascot", ...rest }:
  { variant?: BroVariant; mood?: BroMood; mono?: boolean; animated?: boolean; look?: BroLook; title?: string } & SVGProps<SVGSVGElement>) {
  const c = mono ? MONO : LOOKS[look].c;
  const acc = LOOKS[look].acc;
  return (
    <svg viewBox={VIEWBOX[variant]} role="img" aria-label={title} xmlns="http://www.w3.org/2000/svg" {...rest}>
      <title>{title}</title>
      {variant === "full" && <Body c={c} acc={acc} />}
      <Head mood={mood} c={c} animated={animated} acc={acc} />
    </svg>
  );
}

/** App icon: head on a slate-blue rounded square. */
export function BroAppIcon({ size = 64, ...rest }: { size?: number } & SVGProps<SVGSVGElement>) {
  return (
    <svg width={size} height={size} viewBox="0 0 512 512" role="img" aria-label="BidBro" xmlns="http://www.w3.org/2000/svg" {...rest}>
      <rect width={512} height={512} rx={112} fill="#344F68" />
      <svg x={56} y={44} width={400} height={440} viewBox={VIEWBOX.head}><Head mood="wink" c={COLOR} /></svg>
    </svg>
  );
}

/** Horizontal wordmark: head + "BidBro". */
export function BidBroWordmark({ height = 32, mono = false, className }: { height?: number; mono?: boolean; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className ?? ""}`} style={{ height }}>
      <Bro variant="head" mono={mono} title="" aria-hidden style={{ height: height * 1.1, width: "auto" }} />
      <span className="font-semibold tracking-tight" style={{ fontSize: height * 0.66, lineHeight: 1 }}>
        Bid<span className={mono ? "" : "text-[var(--bb-secondary-ink)]"}>Bro</span>
      </span>
    </span>
  );
}
