import { outlineGrid, parseGrid, type Grid, type Palette } from "./pixelArt";

/** Small hand-drawn pixel icons (outlined automatically). */
type IconDef = { rows: string[]; pal: Palette };

const P = {
  steel: { M: "#aab6d4", m: "#69789c", n: "#e6eefc", G: "#ffd45c", g: "#c8932f" },
  wood: { B: "#9a6234", b: "#5e3a1f", Y: "#e0b070", y: "#c48a4a" },
};

export const ICON_DEFS: Record<string, IconDef> = {
  book: { pal: { w: "#f5ecd2", b: "#5b7bd0", k: "#8a5a31", W: "#d8c9a0" }, rows: [
    "kkkkk.kkkkk",
    "kwwwwkwwwwk",
    "kwbbwkwbbwk",
    "kwwwwkwwwWk",
    "kwbbwkwbbWk",
    "kwwwwkwwwWk",
    "kkkkkkkkkkk",
  ] },
  dumbbell: { pal: { g: "#d3dbee", G: "#8d99b8", h: "#5e6a8a" }, rows: [
    ".gg.....gg.",
    "gGGg...gGGg",
    "gGGhhhhhGGg",
    "gGGhhhhhGGg",
    "gGGg...gGGg",
    ".gg.....gg.",
  ] },
  people: { pal: { S: "#f4b891", T: "#3fae7a", P: "#7b5ce0", H: "#2a2548" }, rows: [
    "..HHH..HHH..",
    "..SSS..SSS..",
    "..SSS..SSS..",
    ".TTTTT.PPPPP",
    "TTTTTTTPPPPP",
    "TTTTTTTPPPPP",
    ".TT.TT.PP.PP",
  ] },
  flask: { pal: { b: "#cfe6ff", w: "#ffffff", P: "#b25cf0", p: "#8a3fd0" }, rows: [
    "..bbb..",
    "..bwb..",
    "..bwb..",
    ".bwPPb.",
    "bwPPPPb",
    "bPPPpPb",
    "bPPpppb",
    ".bbbbb.",
  ] },
  tomato: { pal: { G: "#4fc46a", g: "#2f8d4a", R: "#e8403f", r: "#ff8d85", D: "#a8222f" }, rows: [
    "....GG.GG...",
    ".....GGg....",
    "..RRRGGRRR..",
    ".RrrRRRRRRR.",
    "RRrRRRRRRRRD",
    "RRRRRRRRRRRD",
    "RRRRRRRRRRDD",
    ".RRRRRRRRDD.",
    "..RRRRRDDD..",
  ] },
  log: { pal: { ...P.wood, r: "#6b4326" }, rows: [
    "..bbbbbbbbbb",
    ".bYYYYBBBBBb",
    "bYyyyyYBBBBb",
    "bYyYYyYBBBBb",
    "bYyyyyYBBBBb",
    ".bYYYYBBBBBb",
    "..bbbbbbbbbb",
  ] },
  stone: { pal: { a: "#c0c8dc", b: "#8892ae", c: "#5a6382" }, rows: [
    "...aaaa....",
    "..aaaabb...",
    ".aaaabbbbb.",
    "aaabbbbbbcc",
    "abbbbbbbccc",
    ".bbbbbbcccc",
    "..cccccccc.",
  ] },
  crystal: { pal: { a: "#bff4ff", b: "#4fc3f7", c: "#2b7fd6" }, rows: [
    "....a....",
    "...abb...",
    "..aabbc..",
    ".aabbbbc.",
    ".abbbbcc.",
    "..bbbcc..",
    "...bcc...",
    "....c....",
  ] },
  gem: { pal: { a: "#f0d0ff", b: "#b25cf0", c: "#7a2fc8" }, rows: [
    ".aaaaaa.",
    "abbbbbbc",
    "abbbbbcc",
    ".abbbcc.",
    "..abbc..",
    "...bc...",
  ] },
  coin: { pal: { y: "#fff1a0", Y: "#ffd45c", o: "#d9962b" }, rows: [
    "..YYYY..",
    ".YyyYYo.",
    "YyYYYYYo",
    "YyYooYYo",
    "YyYooYYo",
    "YYYYYYYo",
    ".YYYYYo.",
    "..oooo..",
  ] },
  potion: { pal: { k: "#b08040", g: "#d8ecff", P: "#e0508a", p: "#a02a60", w: "#ffffff" }, rows: [
    "...kk...",
    "...gg...",
    "...gg...",
    "..gggg..",
    ".gPPPPg.",
    "gPwPPPpg",
    "gPPPPppg",
    "gPPPpppg",
    ".gggggg.",
  ] },
  helmet: { pal: { ...P.steel }, rows: [
    "..MMMMMM..",
    ".MMnnnMMm.",
    "MMnnMMMMMm",
    "MMMMMMMMMm",
    "GGGGGGGGGG",
    "MMm.GG.mMM",
    "MMm....mMM",
  ] },
  armor: { pal: { ...P.steel }, rows: [
    "MMM....MMM",
    "MMMMMMMMMm",
    "MMnMMMMnMm",
    "mMMMGGMMMm",
    ".MMMGGMMm.",
    ".MMMMMMMm.",
    ".MMGGGGMm.",
    "..mmmmmm..",
  ] },
  gloves: { pal: { B: "#9a6234", b: "#5e3a1f", Y: "#d08a4a" }, rows: [
    ".B.B.B.B..",
    ".BBBBBBBB.",
    ".BYBYBYBBb",
    ".BBBBBBBBb",
    "..bBBBBBb.",
    "..YYYYYY..",
    "..bbbbbb..",
  ] },
  boots: { pal: { B: "#9a6234", b: "#5e3a1f", Y: "#d08a4a" }, rows: [
    ".BBBB.....",
    ".BYBB.....",
    ".BBBB.....",
    ".BBBBBBB..",
    ".BBBBBBBBb",
    "bbbbbbbbbb",
  ] },
  sword: { pal: { K: "#f2f6ff", k: "#8fa0c4", J: "#ffd45c", b: "#7d4b28" }, rows: [
    "........KK",
    ".......KKk",
    "......KKk.",
    ".....KKk..",
    "..J.KKk...",
    "..JKKk....",
    "...JJ.....",
    "..bJJJ....",
    ".bb..J....",
  ] },
  shield: { pal: { ...P.steel, R: "#c93a52" }, rows: [
    "MMMMMMMMMM",
    "MnnMMRRMMm",
    "MnMMMRRMMm",
    "MMMRRRRRMm",
    "MMMMMRRMMm",
    ".MMMMRRMm.",
    "..MMMRRm..",
    "...mmmm...",
  ] },
  amulet: { pal: { G: "#ffd45c", g: "#7be0ff", c: "#4aa8d6" }, rows: [
    "G......G",
    ".G....G.",
    "..G..G..",
    "...GG...",
    "..gggg..",
    ".ggcggc.",
    "..gccg..",
    "...cc...",
  ] },
  torch: { pal: { f: "#ffe07a", F: "#ff8a2a", R: "#e8403f", B: "#9a6234", b: "#5e3a1f" }, rows: [
    "...f....",
    "..fFf...",
    ".fFFFf..",
    ".fFRFf..",
    "..FRF...",
    "..bBb...",
    "..bBb...",
    "..bBb...",
    "..bBb...",
  ] },
  banner: { pal: { R: "#c93a52", r: "#e8667a", G: "#ffd45c", b: "#5e3a1f" }, rows: [
    "bbbbbbbbbb",
    "RRRRRRRRRR",
    "RrRRGGRRRR",
    "RrRGGGGRRR",
    "RRRRGGRRRR",
    "RRRRRRRRRR",
    "RRRR..RRRR",
    "RRR....RRR",
  ] },
  plant: { pal: { G: "#4fc46a", g: "#2f8d4a", B: "#9a6234", b: "#5e3a1f" }, rows: [
    ".G...G..",
    "GGG.GGG.",
    ".GgGgG..",
    "..GGG...",
    "...g....",
    ".BBBBBB.",
    ".BBBBBb.",
    "..bbbb..",
  ] },
  chest: { pal: { B: "#9a6234", b: "#5e3a1f", Y: "#d08a4a", G: "#ffd45c" }, rows: [
    ".bbbbbbbbbb.",
    "bBYYYYYYYYBb",
    "bBBBBBBBBBBb",
    "bGGGGGGGGGGb",
    "bBBBBGGBBBBb",
    "bBBBBGGBBBBb",
    "bBBBBBBBBBBb",
    ".bbbbbbbbbb.",
  ] },
  lock: { pal: { M: "#aab6d4", m: "#69789c", G: "#ffd45c", d: "#3a3f66" }, rows: [
    "..MMMM..",
    ".Mm..Mm.",
    ".Mm..Mm.",
    "GGGGGGGG",
    "GGGddGGg",
    "GGGddGGg",
    "GGGGGGGg",
    ".gggggg.",
  ] },
  star: { pal: { y: "#fff1a0", Y: "#ffd45c", o: "#d9962b" }, rows: [
    "....Y....",
    "....Y....",
    "...YyY...",
    "YYYYyYYYo",
    ".YYYYYYo.",
    "..YYYYo..",
    "..YYoYYo.",
    ".YYo.oYYo",
  ] },
  brain: { pal: { P: "#f08ac0", p: "#c3569a", w: "#ffc4e4" }, rows: [
    "..PPP.PPP..",
    ".PwPPPPwPP.",
    "PPPpPPpPPPp",
    "PwPPPPPPPPp",
    "PPPpPPpPPPp",
    ".PPPPPPPPp.",
    "..pPPpPPp..",
    "...ppp.pp..",
  ] },
  wisp: { pal: { w: "#ffffff", c: "#9ff3ff", C: "#4fc3f7", k: "#1a1226", p: "#ff9ad0" }, rows: [
    "...ccc...",
    "..cwwwc..",
    ".cwwwwwc.",
    ".cwkwkwCc",
    ".cwwwwwCc",
    ".cpwwwpCc",
    "..cCCCC..",
    "...C.C...",
  ] },
  scroll: { pal: { w: "#f5ecd2", W: "#d8c9a0", r: "#c93a52", k: "#8a5a31" }, rows: [
    "kkkkkkkkkk",
    "kwwwwwwwwk",
    "kwrrrrrwWk",
    "kwwwwwwwWk",
    "kwrrrrwwWk",
    "kwwwwwwwWk",
    "kkkkkkkkkk",
  ] },
};

export type IconName = keyof typeof ICON_DEFS;

export function iconGrid(name: IconName, outline = true): Grid {
  const def = ICON_DEFS[name];
  const g = parseGrid(def.rows, def.pal);
  return outline ? outlineGrid(g) : g;
}

/* ------------------------------ bosses ------------------------------ */
type BossKind = "slime" | "skeleton" | "knight" | "dragon" | "lich";

const mirrorRows = (half: string[], w: number) => half.map(h => { const L = h.padEnd(w, ".").slice(0, w); return L + [...L].reverse().join(""); });

const BOSS_DEFS: Record<Exclude<BossKind, "knight">, { half: string[]; w: number; pal: Palette; extra?: { rows: string[]; pal: Palette; dy: number } }> = {
  slime: { w: 12, pal: { G: "#ffd45c", y: "#fff1a0", s: "#2f9e55", S: "#55d17a", h: "#a8f5be", w: "#ffffff", k: "#1a1226", d: "#1f7a42", r: "#ff7a90" }, half: [
    ".........G..",
    ".......GGGGG",
    ".......GyGGG",
    ".....ssssGss",
    "...sssSSSSSS",
    "..ssSShhSSSS",
    ".ssSShhSSSSS",
    ".sSSSwwSSSSS",
    ".sSSSwkSSSSS",
    ".sSSSSSSSSSS",
    ".sSSSSSSkkkk",
    ".sSSSSSSSkrr",
    ".sdSSSSSSSSS",
    ".sddSSSSSSSS",
    "..sddddddddd",
    "...ss.sss.ss",
  ] },
  skeleton: { w: 12, pal: { b: "#9a9bb8", B: "#e8e6f2", w: "#ffffff", k: "#1a1226", e: "#ff5a6a", N: "#5a2fb0", n: "#8a58f0", s: "#6a6c90", G: "#ffd45c" }, half: [
    ".......bbbbb",
    ".....bbBBBBB",
    "....bBBBBBBB",
    "....bBkkBBBB",
    "....bBkeBBBB",
    "....bBBBBBBk",
    ".....bBBBBkk",
    ".....bBwBwBw",
    "......bbbbbb",
    ".......bBBBB",
    "...NNNNbbbbb",
    "..NnnNBBsBBB",
    "..NNNNbsBBBB",
    "...sbBBBsBBB",
    "....bBBBbBBB",
    ".....bBBBbBB",
    "......bbBBbB",
    ".......bBBbb",
    ".......bBBB.",
    "......sbBBb.",
    ".....bbbBBb.",
    ".....bBBBBB.",
  ] },
  dragon: { w: 16, pal: { H: "#2d6de0", h: "#6ab0ff", c: "#aef0ff", C: "#4fc3f7", d: "#1b3f9a", e: "#ffe35a", k: "#1a1226", w: "#ffffff", W: "#7a58e0", v: "#a58cf0", V: "#4a2fa8", g: "#ffd45c" }, half: [
    ".........h......",
    "........hH...hhH",
    "........HH..HHHH",
    ".......HHHHHHHHH",
    "..vv...HHeeHHHHH",
    ".vWWv..HHekHHHHH",
    "vWWVWv.HHHHHHHkk",
    "vWVVWvvHHHHHHHkk",
    "vWVWVWvHhHwHwHwH",
    "vWVVWVWvHHHHHHHH",
    ".vWVWVWvvHcCCCCC",
    "..vWVWVvvHcCCChC",
    "..vWWVWvHHcCChCC",
    "...vWWvvdHcCCChC",
    "....vvv.dHHcCCCC",
    "........dHHHHHHH",
    "........dHdHH..H",
    "........ddHHg..g",
    ".........ddHHHHH",
  ] },
  lich: { w: 12, pal: { G: "#ffd45c", y: "#fff1a0", b: "#9a9bb8", B: "#e8e6f2", k: "#1a1226", e: "#ff4de0", p: "#3a1d7a", P: "#5b34b8", q: "#8a58f0", s: "#24104e" }, half: [
    ".......G.G.G",
    ".......GGGGG",
    ".....bbbbbbb",
    "....bBBBBBBB",
    "....bBkeBBBB",
    "....bBkkBBBB",
    "....bBBBBBBk",
    ".....bBkBkBk",
    "....pppbbbbb",
    "...ppPPpppPP",
    "..ppPPqPPPPP",
    "..pPPPPqPPPP",
    "..pPPPPPPqPP",
    "..pPPqPPPPPP",
    ".ppPPPPPPPPP",
    ".pPPPPqPPPsP",
    ".pPPPPPPPPPP",
    ".pPPqPPPPPPP",
    "ppPPPPPPPqPP",
    "pPPPPPPPPPPP",
    "pp.PP.PPP.PP",
  ], extra: { dy: 3, pal: { s: "#6a4a2a", q: "#c9a4ff", e: "#ff4de0" }, rows: ["...ee.", "..eqqe.", "...ee.", "....s.", "....s.", "....s.", "....s.", "....s.", "....s.", "....s.", "....s.", "....s.", "....s.", "....s.", "....s.", "....s.", "....s.", "....s."] } },
};

export function bossGrid(kind: BossKind = "knight"): Grid {
  if (kind === "knight") return knightGrid();
  const def = BOSS_DEFS[kind];
  let g = parseGrid(mirrorRows(def.half, def.w), def.pal);
  if (def.extra) {
    const w = g[0].length, ex = parseGrid(def.extra.rows, def.extra.pal);
    g = g.map(r => [...r, null, null, null, null, null, null, null]);
    ex.forEach((r, y) => r.forEach((c, x) => { const yy = y + def.extra!.dy; if (c && g[yy]) g[yy][w + 1 + x] = c; }));
  }
  return outlineGrid(g);
}

/** The Shadow Knight (28 x 30 + sword). Left half mirrored. */
function knightGrid(): Grid {
  const half = [
    "....Hh.....HHH",
    "....HH.MMMMMMM",
    ".....HMMMMnnMM",
    "......MMMMMMMM",
    "......MMmmmmmm",
    "......MmeeemMM",
    "......MMMMMMMM",
    ".....MMMMMMMMM",
    "...MMMMMMMMMMM",
    "..NNNNMMMnnMMM",
    "..NNNNNMMMMMMM",
    "..NNnNMMMMeeMM",
    "...MMMMMMMeeMM",
    "...MMMMMMMMMMM",
    "...MMMMMGGGGGG",
    "....MMMMMMMMMM",
    ".....mMMMMMMMM",
    ".....MMMMMMMMM",
    ".....MMMMMMMMM",
    ".....MMMMMM...",
    ".....MMMMMM...",
    ".....MMMMMM...",
    "....mmMMMMM...",
  ];
  const pal: Palette = { H: "#6a3bd0", h: "#a77bff", M: "#3b3f78", m: "#252a58", n: "#7a82c8", N: "#5a2fb0", e: "#ff4de0", G: "#ffd45c" };
  const rows = half.map(h => {
    const L = h.padEnd(14, ".").slice(0, 14);
    return L + [...L].reverse().join("");
  });
  const g = parseGrid(rows, pal);
  // glowing sword on the right side
  const sword = parseGrid([
    "..pp", "..pP", "..pP", "..pP", "..pP", "..pP", "..pP", "..pP", "..pP", "..pP", "..pP", "..pP", ".GGGG", "..bb", "..bb",
  ], { p: "#c9a4ff", P: "#7a3fe0", G: "#ffd45c", b: "#4d2d1a" });
  const out = g.map(r => [...r, null, null, null, null, null]);
  sword.forEach((r, y) => r.forEach((c, x) => { if (c && out[y + 8]) out[y + 8][28 + x] = c; }));
  return outlineGrid(out);
}
