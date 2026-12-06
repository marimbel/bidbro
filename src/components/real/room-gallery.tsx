"use client";
import { useState } from "react";
import { ROOMS } from "@/lib/real/rooms";
import type { DesignStyle } from "@/lib/real/styles";
import type { Palette } from "@/lib/real/palettes";
import { PaletteImage, StyleImage } from "./style-image";
import { cn } from "@/lib/utils";

/** Room-by-room gallery (kitchen, living room, bedroom…) for a style or a palette. */
export function RoomGallery({ style, palette, rooms }: { style?: DesignStyle; palette?: Palette; rooms?: string[] }) {
  const list = ROOMS.filter((r) => !rooms || rooms.includes(r.slug));
  const [room, setRoom] = useState<string>(list[0].slug);
  const name = style?.name ?? palette?.name ?? "";
  return (
    <div>
      <div className="aspect-[4/3] overflow-hidden rounded-bb border border-line bg-bg">
        {style ? <StyleImage style={style} room={room} priority /> : <PaletteImage palette={palette!} room={room} priority />}
      </div>
      <div role="tablist" aria-label={`${name} rooms`} className="mt-3 flex flex-wrap gap-1.5">
        {list.map((r) => (
          <button key={r.slug} role="tab" aria-selected={room === r.slug} onClick={() => setRoom(r.slug)}
            className={cn("rounded-full border px-3 py-1 text-sm", room === r.slug ? "border-primary bg-primary text-white" : "border-line hover:bg-lightblue")}>{r.label}</button>
        ))}
      </div>
      <ul className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-7" aria-hidden>
        {list.map((r) => (
          <li key={r.slug}><button tabIndex={-1} onClick={() => setRoom(r.slug)} className={cn("block aspect-[4/3] w-full overflow-hidden rounded-[6px] border-2", room === r.slug ? "border-primary" : "border-transparent")}>
            {style ? <StyleImage style={style} room={r.slug} /> : <PaletteImage palette={palette!} room={r.slug} />}</button></li>
        ))}
      </ul>
    </div>
  );
}
