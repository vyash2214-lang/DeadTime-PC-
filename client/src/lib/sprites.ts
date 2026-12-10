import { compose, outlineGrid, parseGrid, shade, type Grid, type Palette } from "./pixelArt";

/* ------------------------------------------------------------------ *
 *  HERO — 24 x 28 canvas, outlined automatically (-> 26 x 30 px).
 *  Left half is authored (10 cols), mirrored, then light is cast from the
 *  upper-left by darkening the right-hand edge.  Layers (back to front):
 *  cape, body, amulet, helm, shield, sword.
 * ------------------------------------------------------------------ */

const W = 24;
const OX = 2; // x-offset of the 20-col body inside the 24-col canvas

/** Mirror a left half (10 chars) to 20 chars; right edge gets the "shadow" letter map. */
function mirror(half: string, shadow: Record<string, string> = {}): string {
  const left = half.padEnd(10, ".");
  const right = [...left].reverse().map((c, i) => (i >= 6 ? shadow[c] ?? c : c)).join("");
  return left + right;
}
const SHADOW = { T: "t", C: "c", d: "C", S: "s", H: "H" };
const place = (rows20: string[], rowOffset = 0, total = 28): string[] => {
  const out = rows20.map(r => ".".repeat(OX) + r + ".".repeat(W - OX - 20));
  return [...Array(rowOffset).fill(".".repeat(W)), ...out, ...Array(Math.max(0, total - rowOffset - out.length)).fill(".".repeat(W))];
};
const blank = (n: number) => Array(n).fill(".".repeat(W));

const CAPE_HALF = [
  ".....CCCCC", // 12
  "...CCCCCCC", // 13
  "..dCCCCCCC", // 14
  ".dCCCCCCCC", // 15
  ".dCCCCCCCC", // 16
  ".CCCCCCCCC", // 17
  ".CCCCCCCCC", // 18
  ".CCCCCCCCC", // 19
  ".CCCCCCCCC", // 20
  ".CCCCCCCCc", // 21
  ".CCCCCCCcc", // 22
  ".CCC.CCCcc", // 23
  ".CC...CC.c", // 24
];

const BODY_HALF = [
  "......H.HH", // 0
  "....HHHHHH", // 1
  "...HHHhHHH", // 2
  "...HHHHHHH", // 3
  "...HHHHSSH", // 4
  "...HHSSSSS", // 5
  "...HSSSSSS", // 6
  "....SSSESS", // 7
  "....SSSESS", // 8
  "....SrSSSS", // 9
  ".....sSSSS", // 10
  "......ssSS", // 11
  ".......sSS", // 12
  "....TTTTTT", // 13
  "...TTTTuuT", // 14
  "...TTTTTuT", // 15
  "...tTTTTTT", // 16
  "...ZZBBBBG", // 17
  "...ZzTTTTT", // 18
  ".....tTTTT", // 19
  "......PPPP", // 20
  "......PPP.", // 21
  "......PPP.", // 22
  ".....OOOO.", // 23
  ".....OOOO.", // 24
  "....ooOOO.", // 25
];

const HELM_HALF = [
  "......MMMM", // 0
  "....MMMnnM", // 1
  "...MMMnnnM", // 2
  "...MMMMMMM", // 3
  "...GGGGGGg", // 4
  "...Mm.....", // 5
  "...Mm.....", // 6
];
const HOOD_HALF = [
  "......ppPP", // 0
  "....ppPPqP", // 1
  "...ppPPqqP", // 2
  "...ppPPPPP", // 3
  "...qqqqqqq", // 4
  "...pP.....", // 5
  "...pP.....", // 6
];

const grid = (rows: string[], pal: Palette): Grid => parseGrid(rows, pal);

const BASE_PAL: Palette = {
  H: "#272548", h: "#5560a8", S: "#f4b891", s: "#d98b6b", r: "#ee8b84", E: "#1a1226",
  T: "#3f86d6", t: "#2a5aa6", u: "#86c6f7", B: "#7d4b28", G: "#ffd45c",
  Z: "#f4b891", z: "#d98b6b", P: "#2e3068", O: "#8d5a31", o: "#4d2d1a",
  C: "#c93a52", c: "#8d2339", d: "#ec6a7e",
};

export type HeroOptions = {
  capeColor: string;
  armor: "cloth" | "plate";
  helm: "none" | "hood" | "helm";
  weapon: "none" | "bronze" | "moonsteel";
  shield: boolean;
  gloves: boolean;
  boots: boolean;
  amulet: boolean;
};
export const DEFAULT_HERO: HeroOptions = { capeColor: "#c93a52", armor: "cloth", helm: "none", weapon: "bronze", shield: false, gloves: false, boots: true, amulet: false };


function swordRows(): string[] {
  const rows = blank(28);
  const set = (y: number, x: number, c: string) => { rows[y] = rows[y].slice(0, x) + c + rows[y].slice(x + 1); };
  set(2, 20, "K");
  for (let y = 3; y <= 15; y++) { set(y, 20, "K"); set(y, 21, "k"); }
  set(2, 21, ".");
  for (let x = 18; x <= 23; x++) set(16, x, "J");
  set(17, 20, "B"); set(17, 21, "B");
  set(18, 20, "b"); set(18, 21, "B");
  set(19, 20, "J"); set(19, 21, "J");
  return rows;
}

function shieldRows(): string[] {
  const rows = blank(28);
  const set = (y: number, x: number, c: string) => { rows[y] = rows[y].slice(0, x) + c + rows[y].slice(x + 1); };
  const shape = [
    ".hhhh.",
    "hMMMMm",
    "hMGGMm",
    "hMGGMm",
    "hMMMMm",
    ".mMMm.",
    "..mm..",
  ];
  shape.forEach((r, i) => [...r].forEach((c, x) => { if (c !== ".") set(15 + i, x, c); }));
  return rows;
}

export function buildHero(opts: HeroOptions): Grid {
  const plate = opts.armor === "plate";
  const pal: Palette = {
    ...BASE_PAL,
    C: opts.capeColor, c: shade(opts.capeColor, -0.17), d: shade(opts.capeColor, 0.13),
    ...(plate ? { T: "#a3b6d8", t: "#65799f", u: "#e0eaf9", B: "#4e5f86" } : {}),
    ...(opts.gloves ? { Z: "#6b4528", z: "#47291a" } : {}),
    ...(opts.boots ? {} : { O: "#3b3d6e", o: "#23244a" }),
    K: opts.weapon === "moonsteel" ? "#cfe9ff" : "#f2dcae",
    k: opts.weapon === "moonsteel" ? "#6aa9f0" : "#c29555",
    J: "#ffd45c", b: "#4d2d1a",
    M: "#aab6d4", m: "#69789c", n: "#e6eefc", g: "#7be0ff",
    p: "#6f3fd0", P: "#8a58f0", q: "#b890ff",
  };
  // P is shared by pants and hood, so each gets its own palette.
  const bodyPal: Palette = { ...pal, P: "#2e3068" };
  const hoodPal: Palette = { ...pal, p: "#5a2fb8", P: "#7e4ce6", q: "#b890ff" };

  const row20 = ".".repeat(20);
  const cape = grid(place([...Array(12).fill(row20), ...CAPE_HALF.map(h => mirror(h, SHADOW))]), pal);
  const body = grid(place(BODY_HALF.map(h => mirror(h, SHADOW))), bodyPal);
  let out = compose(cape, body);

  if (opts.amulet) {
    const chain = [...Array(14).fill(row20), "........G..G........", ".........GG.........", "........gggg........"];
    out = compose(out, grid(place(chain), pal));
  }
  if (opts.helm === "helm") out = compose(out, grid(place(HELM_HALF.map(h => mirror(h, { M: "m", n: "M" }))), pal));
  if (opts.helm === "hood") out = compose(out, grid(place(HOOD_HALF.map(h => mirror(h, { P: "p" }))), hoodPal));
  if (opts.shield) out = compose(out, grid(shieldRows(), pal));
  if (opts.weapon !== "none") out = compose(out, grid(swordRows(), pal));
  return outlineGrid(out);
}

export { compose, outlineGrid, parseGrid };
