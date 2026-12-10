import { useEffect, useMemo, useRef } from "react";
import { gridToCanvas, gridToUrl } from "@/lib/pixelArt";
import { bossGrid, iconGrid, type IconName } from "@/lib/icons";
import { GEAR_BY_ID } from "@/lib/rpg";
import type { Game } from "@/lib/game";
import { buildHero, DEFAULT_HERO, type HeroOptions } from "@/lib/sprites";
import { paintScene, type SceneKind } from "@/lib/scenes";

/* ---------- Icons ---------- */
export function PixelIcon({ name, scale = 2, className = "", outline = true }: { name: IconName; scale?: number; className?: string; outline?: boolean }) {
  const s = useMemo(() => gridToUrl(`icon:${name}:${outline}`, () => iconGrid(name, outline)), [name, outline]);
  return <img className={`pxl ${className}`} src={s.url} width={s.w * scale} height={s.h * scale} alt="" aria-hidden="true" draggable={false} />;
}

/* ---------- Hero ---------- */
export const heroKey = (o: HeroOptions) => Object.values(o).join("|");

export function heroOptionsFromGame(g: Pick<Game, "equipment" | "profile">): HeroOptions {
  const it = (slot: keyof Game["equipment"]) => GEAR_BY_ID[g.equipment[slot] ?? ""];
  const armor = it("armor"), helmet = it("helmet"), weapon = it("weapon");
  return {
    ...DEFAULT_HERO,
    capeColor: g.profile.capeColor,
    armor: armor?.look === "plate" ? "plate" : "cloth",
    helm: helmet?.look === "helm" ? "helm" : "none",
    weapon: weapon ? (weapon.look === "moonsteel" ? "moonsteel" : "bronze") : "none",
    shield: !!it("shield"), gloves: !!it("gloves"), boots: !!it("boots"), amulet: !!it("accessory"),
  };
}

export function PixelHero({ options, scale = 4, className = "", bob = true }: { options?: Partial<HeroOptions>; scale?: number; className?: string; bob?: boolean }) {
  const o = { ...DEFAULT_HERO, ...options };
  const s = useMemo(() => gridToUrl(`hero:${heroKey(o)}`, () => buildHero(o)), [heroKey(o)]);
  return <img className={`pxl pixel-hero ${bob ? "bob" : ""} ${className}`} src={s.url} width={s.w * scale} height={s.h * scale} alt="DeadTime hero" draggable={false} />;
}

export function PixelBoss({ kind = "knight", scale = 4, className = "" }: { kind?: "slime" | "skeleton" | "knight" | "dragon" | "lich"; scale?: number; className?: string }) {
  const s = useMemo(() => gridToUrl(`boss:${kind}`, () => bossGrid(kind)), [kind]);
  return <img className={`pxl pixel-boss ${className}`} src={s.url} width={s.w * scale} height={s.h * scale} alt="" aria-hidden="true" draggable={false} />;
}

/* ---------- Scene ---------- */
export function PixelScene({ kind = "hero", hero, scale = 3, heroScale = 1, houseTier, decor, className = "", seed = 7 }: {
  kind?: SceneKind; hero?: Partial<HeroOptions> | false; scale?: number; heroScale?: number; houseTier?: number; decor?: string[]; className?: string; seed?: number;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const heroOpts = hero ? { ...DEFAULT_HERO, ...hero } : null;
  const hk = heroOpts ? heroKey(heroOpts) : "none";

  useEffect(() => {
    const el = wrap.current, canvas = ref.current;
    if (!el || !canvas) return;
    const draw = () => {
      const w = Math.max(24, Math.round(el.clientWidth / scale));
      const h = Math.max(16, Math.round(el.clientHeight / scale));
      const heroCanvas = heroOpts ? gridToCanvas(buildHero(heroOpts), 1) : null;
      paintScene(canvas, w, h, kind, { seed, hero: heroCanvas, heroScale, houseTier, decor });
    };
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(el);
    return () => ro.disconnect();
  }, [kind, scale, heroScale, houseTier, hk, seed, (decor ?? []).join(",")]);

  return <div ref={wrap} className={`pixel-scene-wrap ${className}`} aria-hidden="true"><canvas ref={ref} className="pixel-scene-canvas" /></div>;
}

/* ---------- Title lettering ("DeadTime") ---------- */
const GLYPHS: Record<string, string[]> = {
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  e: ["00000", "00000", "01110", "10001", "11111", "10000", "01110"],
  a: ["00000", "00000", "01110", "00001", "01111", "10001", "01111"],
  d: ["00001", "00001", "01111", "10001", "10001", "10001", "01111"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  i: ["010", "000", "110", "010", "010", "010", "111"],
  m: ["00000", "00000", "11010", "10101", "10101", "10101", "10101"],
};

export function PixelTitle({ text = "DeadTime", scale = 6, className = "" }: { text?: string; scale?: number; className?: string }) {
  const cells: { x: number; y: number }[] = [];
  let cx = 1;
  [...text].forEach(ch => {
    const g = GLYPHS[ch];
    if (!g) { cx += 3; return; }
    g.forEach((row, y) => [...row].forEach((v, x) => { if (v === "1") cells.push({ x: cx + x, y: y + 1 }); }));
    cx += g[0].length + 1;
  });
  const W = cx + 1, H = 9;
  const id = useMemo(() => `pt-${Math.random().toString(36).slice(2, 7)}`, []);
  return (
    <svg className={`pixel-title ${className}`} width={W * scale} height={H * scale} viewBox={`0 0 ${W} ${H}`} shapeRendering="crispEdges" role="img" aria-label={text}>
      <defs>
        <linearGradient id={id} x1="0" y1="1" x2="0" y2="8" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#ffffff" /><stop offset=".55" stopColor="#d8cdfc" /><stop offset="1" stopColor="#a58cf0" />
        </linearGradient>
      </defs>
      <g transform="translate(0.5 0.9)" fill="#0d0820">{cells.map((c, i) => <rect key={`s${i}`} x={c.x - 0.5} y={c.y - 0.5} width={2} height={2} />)}</g>
      <g fill="#4a22a8" stroke="#2a1068" strokeWidth={1.2} strokeLinejoin="miter">{cells.map((c, i) => <rect key={`o${i}`} x={c.x} y={c.y} width={1} height={1} />)}</g>
      <g fill={`url(#${id})`}>{cells.map((c, i) => <rect key={`f${i}`} x={c.x} y={c.y} width={1} height={1} />)}</g>
    </svg>
  );
}
