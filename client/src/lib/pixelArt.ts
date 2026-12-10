/**
 * DeadTime pixel-art engine.
 *
 * Sprites are authored as ASCII grids + a palette. They are rasterised once into
 * tiny canvases and exposed as data-URLs, which the UI draws with
 * `image-rendering: pixelated` so every pixel stays razor sharp at any size.
 */

export type Palette = Record<string, string>;
export type Grid = (string | null)[][];

export const OUTLINE = "#150f2e";

/** Parse ASCII rows into a colour grid. "." (or space) is transparent. */
export function parseGrid(rows: string[], palette: Palette): Grid {
  const w = Math.max(...rows.map(r => r.length));
  return rows.map(row => {
    const out: (string | null)[] = [];
    for (let x = 0; x < w; x++) {
      const ch = row[x] ?? ".";
      out.push(ch === "." || ch === " " ? null : palette[ch] ?? null);
    }
    return out;
  });
}

/** Add a 1px outline around every opaque pixel (8-neighbourhood) and pad the grid. */
export function outlineGrid(grid: Grid, color = OUTLINE): Grid {
  const h = grid.length;
  const w = grid[0]?.length ?? 0;
  const out: Grid = Array.from({ length: h + 2 }, () => Array<string | null>(w + 2).fill(null));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (grid[y][x]) out[y + 1][x + 1] = grid[y][x];
  for (let y = 0; y < h + 2; y++) {
    for (let x = 0; x < w + 2; x++) {
      if (out[y][x]) continue;
      let touch = false;
      for (let dy = -1; dy <= 1 && !touch; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const gy = y + dy - 1;
          const gx = x + dx - 1;
          if (gy >= 0 && gy < h && gx >= 0 && gx < w && grid[gy][gx]) { touch = true; break; }
        }
      }
      if (touch) out[y][x] = color;
    }
  }
  return out;
}

/** Overlay `top` onto `base` (same coordinate system, `top` offset by dx,dy). */
export function compose(base: Grid, top: Grid, dx = 0, dy = 0): Grid {
  const h = Math.max(base.length, top.length + dy);
  const w = Math.max(base[0]?.length ?? 0, (top[0]?.length ?? 0) + dx);
  const out: Grid = Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => base[y]?.[x] ?? null));
  top.forEach((row, y) => row.forEach((c, x) => { if (c && y + dy >= 0 && x + dx >= 0) out[y + dy][x + dx] = c; }));
  return out;
}

export function flipGrid(grid: Grid): Grid {
  return grid.map(r => [...r].reverse());
}

export function gridToCanvas(grid: Grid, scale = 1): HTMLCanvasElement {
  const h = grid.length;
  const w = grid[0]?.length ?? 0;
  const canvas = document.createElement("canvas");
  canvas.width = w * scale;
  canvas.height = h * scale;
  const ctx = canvas.getContext("2d")!;
  grid.forEach((row, y) => row.forEach((c, x) => { if (c) { ctx.fillStyle = c; ctx.fillRect(x * scale, y * scale, scale, scale); } }));
  return canvas;
}

const urlCache = new Map<string, { url: string; w: number; h: number }>();

/** Rasterise (cached) and return a data URL + native pixel size. */
export function gridToUrl(key: string, build: () => Grid) {
  const hit = urlCache.get(key);
  if (hit) return hit;
  const grid = build();
  const canvas = gridToCanvas(grid, 1);
  const entry = { url: canvas.toDataURL("image/png"), w: canvas.width, h: canvas.height };
  urlCache.set(key, entry);
  return entry;
}

/** Tiny deterministic RNG so scenes look identical on every render. */
export function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return (s >>> 0) / 4294967296;
  };
}

export function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const r = clamp((n >> 16) + 255 * amt);
  const g = clamp(((n >> 8) & 255) + 255 * amt);
  const b = clamp((n & 255) + 255 * amt);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}
