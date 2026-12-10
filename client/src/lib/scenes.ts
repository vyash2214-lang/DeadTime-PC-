import { rng } from "./pixelArt";

export type SceneKind = "hero" | "world" | "dungeon" | "night" | "level";
export type SceneOptions = { seed?: number; hero?: HTMLCanvasElement | null; heroScale?: number; houseTier?: number; decor?: string[] };

type Ctx = CanvasRenderingContext2D;
const px = (c: Ctx, x: number, y: number, w: number, h: number, col: string) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };

function sky(c: Ctx, W: number, H: number, bottom: number, level = false) {
  const bands = level
    ? ["#0a0a26", "#16113f", "#251a5e", "#3a2680", "#55329f", "#7a45b8", "#a55fc4"]
    : ["#070b24", "#0b1236", "#121a4c", "#1c2264", "#2a2a7a", "#3f3590", "#58409f"];
  const bh = bottom / bands.length;
  bands.forEach((col, i) => {
    px(c, 0, i * bh, W, bh + 1, col);
    if (i > 0) {
      // 2-row checker dither on the seam
      for (let k = 0; k < 2; k++) for (let x = (k % 2); x < W; x += 2) px(c, x, i * bh - 1 + k, 1, 1, col);
    }
  });
}

function stars(c: Ctx, W: number, H: number, bottom: number, r: () => number) {
  const n = Math.round((W * bottom) / 85);
  for (let i = 0; i < n; i++) {
    const x = Math.floor(r() * W), y = Math.floor(r() * bottom * 0.85);
    const big = r() > 0.88;
    const col = r() > 0.5 ? "#ffffff" : r() > 0.5 ? "#b9c6ff" : "#ffe9a8";
    px(c, x, y, 1, 1, col);
    if (big) { px(c, x - 1, y, 1, 1, "rgba(255,255,255,.5)"); px(c, x + 1, y, 1, 1, "rgba(255,255,255,.5)"); px(c, x, y - 1, 1, 1, "rgba(255,255,255,.5)"); px(c, x, y + 1, 1, 1, "rgba(255,255,255,.5)"); }
  }
}

function moon(c: Ctx, cx: number, cy: number, r: number) {
  const disc = (rad: number, col: string) => { c.fillStyle = col; for (let y = -rad; y <= rad; y++) { const w = Math.floor(Math.sqrt(rad * rad - y * y)); c.fillRect(Math.round(cx - w), Math.round(cy + y), w * 2 + 1, 1); } };
  disc(r + 7, "rgba(120,130,255,.07)");
  disc(r + 4, "rgba(150,160,255,.12)");
  disc(r + 2, "rgba(190,195,255,.2)");
  disc(r, "#f6f1d8");
  // shadow side + craters
  c.save();
  c.beginPath(); c.rect(cx - r, cy - r, r * 2 + 1, r * 2 + 1); c.clip();
  for (let y = -r; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r - y * y)); px(c, cx + w - Math.max(1, Math.round(r * 0.3)), cy + y, Math.max(1, Math.round(r * 0.3)) + 1, 1, "#d8d2b0"); }
  c.restore();
  px(c, cx - r * 0.4, cy - r * 0.35, 2, 2, "#d6d0ae"); px(c, cx + r * 0.1, cy + r * 0.2, 3, 2, "#d6d0ae"); px(c, cx - r * 0.5, cy + r * 0.3, 1, 1, "#d6d0ae");
}

function pine(c: Ctx, x: number, base: number, h: number, tone: 0 | 1 | 2) {
  const cols = [["#0d2f3d", "#143f50", "#0a2431"], ["#17604a", "#1f7a58", "#114a39"], ["#1f8a55", "#2fae66", "#176b41"]][tone];
  const tiers = Math.max(3, Math.round(h / 6));
  const trunkH = Math.max(2, Math.round(h * 0.12));
  px(c, x - 1, base - trunkH, 2, trunkH, "#4a2d1c");
  for (let t = 0; t < tiers; t++) {
    const top = base - h + (t * (h - trunkH)) / tiers;
    const tierH = (h - trunkH) / tiers + 3;
    const maxW = 2 + ((t + 1) / tiers) * (h * 0.28);
    for (let row = 0; row < tierH; row++) {
      const w = Math.max(1, Math.round((row / tierH) * maxW));
      px(c, x - w, top + row, w * 2 + 1, 1, cols[0]);
      px(c, x - w, top + row, Math.max(1, Math.round(w * 0.5)), 1, cols[1]);
      px(c, x + w - Math.max(0, Math.round(w * 0.3)), top + row, Math.max(1, Math.round(w * 0.3)) + 1, 1, cols[2]);
    }
  }
}

function castle(c: Ctx, x: number, base: number, w: number, h: number) {
  const wall = "#262a6e", dark = "#1b1f56", roof = "#3b2a8e", lit = "#ffd45c";
  px(c, x, base - h * 0.55, w, h * 0.55, wall);
  px(c, x, base - h * 0.55, w, 1, "#343a8c");
  for (let i = 0; i < w; i += 3) px(c, x + i, base - h * 0.55 - 2, 2, 2, wall);
  const tower = (tx: number, tw: number, th: number) => {
    px(c, tx, base - th, tw, th, wall);
    px(c, tx + tw - 2, base - th, 2, th, dark);
    for (let r = 0; r < tw + 2; r += 1) { const rw = tw + 2 - r * 2; if (rw <= 0) break; px(c, tx - 1 + r, base - th - r - 1, rw, 1, roof); }
    px(c, tx + tw / 2, base - th - tw / 2 - 5, 1, 4, "#9aa3ff");
    px(c, tx + tw / 2 - 1, base - th * 0.7, 2, 3, lit);
  };
  tower(x - 3, 7, h);
  tower(x + w - 5, 7, h * 0.85);
  tower(x + w / 2 - 3, 7, h * 1.08);
  px(c, x + 5, base - h * 0.35, 2, 3, lit); px(c, x + w - 9, base - h * 0.35, 2, 3, lit);
}

function house(c: Ctx, x: number, base: number, s: number, tier: number) {
  const w = Math.round(26 * s), h = Math.round(15 * s);
  px(c, x, base - h, w, h, "#8a5a31");
  for (let i = 2; i < h; i += 3) px(c, x, base - h + i, w, 1, "#6e4425");
  px(c, x, base - h, 1, h, "#a87440"); px(c, x + w - 2, base - h, 2, h, "#5e3a1f");
  // roof
  const rh = Math.round(11 * s);
  for (let r = 0; r < rh; r++) {
    const rw = w + 8 - Math.round((r * (w + 8)) / (rh * 1.05));
    px(c, x - 4 + (w + 8 - rw) / 2, base - h - r - 1, rw, 1, r % 3 === 2 ? "#7b2a3b" : "#a63c4e");
  }
  px(c, x + w * 0.72, base - h - rh + 1, 3, 5, "#5e3a1f"); // chimney
  const win = (wx: number) => { px(c, wx - 1, base - h * 0.78, 6, 6, "rgba(255,210,90,.25)"); px(c, wx, base - h * 0.74, 4, 4, "#ffd45c"); px(c, wx + 1, base - h * 0.74, 1, 4, "#fff1a0"); px(c, wx + 2, base - h * 0.74 + 2, 1, 1, "#d9962b"); };
  win(x + 3); win(x + w - 7);
  px(c, x + w / 2 - 2, base - h * 0.55, 5, Math.round(h * 0.55), "#4d2d1a");
  px(c, x + w / 2 + 1, base - h * 0.3, 1, 1, "#ffd45c");
  if (tier >= 3) { px(c, x + w + 1, base - h - 2, 12, h + 2, "#8a5a31"); px(c, x + w + 1, base - h - 3, 12, 2, "#a63c4e"); px(c, x + w + 4, base - h + 3, 4, 4, "#ffd45c"); }
}

function decor(c: Ctx, ids: string[], houseX: number, groundTop: number, s: number) {
  const w = Math.round(26 * s), h = Math.round(15 * s);
  if (ids.includes("torch")) { const x = houseX - 6; px(c, x, groundTop - 12, 2, 12, "#4d2d1a"); px(c, x - 1, groundTop - 17, 4, 5, "#ff8a2a"); px(c, x, groundTop - 20, 2, 4, "#ffd45c"); px(c, x - 5, groundTop - 22, 12, 14, "rgba(255,170,70,.14)"); }
  if (ids.includes("banner")) { const x = houseX + Math.round(w / 2) - 5; px(c, x, groundTop - h - 2, 10, 1, "#5e3a1f"); px(c, x + 1, groundTop - h - 1, 8, 9, "#c93a52"); px(c, x + 4, groundTop - h + 2, 2, 3, "#ffd45c"); px(c, x + 1, groundTop - h + 8, 3, 1, "#c93a52"); px(c, x + 6, groundTop - h + 8, 3, 1, "#c93a52"); }
  if (ids.includes("garden")) { const x = houseX + w + 6; for (let i = 0; i < 6; i++) { const fx = x + i * 3, fy = groundTop - 3 - (i % 2); px(c, fx, fy, 1, 3, "#2f8d4a"); px(c, fx - 1, fy - 2, 3, 2, i % 3 === 0 ? "#9ff3ff" : i % 3 === 1 ? "#ff9ad0" : "#ffe58a"); } }
  if (ids.includes("chest")) { const x = houseX - 14; px(c, x, groundTop - 7, 9, 7, "#8a5a31"); px(c, x, groundTop - 7, 9, 2, "#a87440"); px(c, x, groundTop - 4, 9, 1, "#ffd45c"); px(c, x + 4, groundTop - 5, 1, 2, "#ffd45c"); }
}

function ground(c: Ctx, W: number, H: number, top: number, r: () => number, ledge = false) {
  const gy = (x: number) => (ledge && x < W * 0.46 ? top - Math.round(H * 0.07) : top);
  for (let x = 0; x < W; x++) {
    const y = gy(x);
    px(c, x, y, 1, 1, "#9bef72");
    px(c, x, y + 1, 1, 2, "#47b95b");
    px(c, x, y + 3, 1, 1, "#2f8d4a");
    px(c, x, y + 4, 1, H - y, "#6b4328");
    if ((x * 7 + y) % 5 === 0) px(c, x, y + 5 + (x % 4), 2, 1, "#8a5a36");
    if ((x * 13) % 9 === 0) px(c, x, y + 7 + (x % 5), 1, 1, "#4a2d1c");
    if (r() > 0.9) px(c, x, y - 1, 1, 1, "#47b95b");
  }
  // cliff edge shadow
  if (ledge) { const ex = Math.round(W * 0.46); px(c, ex, top - Math.round(H * 0.07), 1, Math.round(H * 0.07) + 4, "#4a2d1c"); }
}

function fireflies(c: Ctx, W: number, H: number, r: () => number, n = 8) {
  for (let i = 0; i < n; i++) { const x = Math.floor(r() * W), y = Math.floor(H * (0.5 + r() * 0.3)); px(c, x, y, 1, 1, "#d9ff7a"); px(c, x - 1, y, 3, 1, "rgba(217,255,122,.25)"); }
}

function dungeon(c: Ctx, W: number, H: number, r: () => number) {
  px(c, 0, 0, W, H, "#1b1237");
  // brick wall
  const bh = 6, bw = 12;
  for (let y = 0, row = 0; y < H * 0.72; y += bh, row++) {
    for (let x = -(row % 2) * (bw / 2); x < W; x += bw) {
      const tone = ["#2d2050", "#33255a", "#291c49"][(Math.floor(x / bw) + row * 3) % 3];
      px(c, x + 1, y + 1, bw - 1, bh - 1, tone);
      px(c, x + 1, y + 1, bw - 1, 1, "rgba(255,255,255,.05)");
    }
  }
  // purple glow
  const g = c.createRadialGradient(W / 2, H * 0.55, 4, W / 2, H * 0.55, W * 0.55);
  g.addColorStop(0, "rgba(150,70,255,.55)"); g.addColorStop(1, "rgba(150,70,255,0)");
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  // floor tiles
  const fy = Math.round(H * 0.72);
  px(c, 0, fy, W, H - fy, "#3a2b5c");
  for (let y = fy; y < H; y += 5) px(c, 0, y, W, 1, "#241a42");
  for (let x = 0; x < W; x += 12) px(c, x, fy, 1, H - fy, "#241a42");
  px(c, 0, fy, W, 1, "#6b55a8");
  // torches
  [W * 0.09, W * 0.91].forEach(tx => {
    px(c, tx - 1, fy - 20, 2, 12, "#4d2d1a");
    px(c, tx - 3, fy - 24, 6, 4, "#ff8a2a"); px(c, tx - 2, fy - 28, 4, 5, "#ffb13a"); px(c, tx - 1, fy - 31, 2, 4, "#fff0a0");
    px(c, tx - 8, fy - 32, 16, 18, "rgba(255,150,60,.08)");
  });
  for (let i = 0; i < 6; i++) px(c, Math.floor(r() * W), Math.floor(r() * H * 0.7), 1, 1, "rgba(200,150,255,.7)");
}

/** Paint a whole scene at logical resolution W x H. */
export function paintScene(canvas: HTMLCanvasElement, W: number, H: number, kind: SceneKind, opts: SceneOptions = {}) {
  canvas.width = W; canvas.height = H;
  const c = canvas.getContext("2d")!;
  c.imageSmoothingEnabled = false;
  const r = rng((opts.seed ?? 7) + W * 3 + H);

  if (kind === "dungeon") { dungeon(c, W, H, r); return; }

  const groundTop = Math.round(H * (kind === "world" ? 0.8 : 0.78));
  sky(c, W, H, groundTop, kind === "level");
  stars(c, W, groundTop, groundTop, r);
  moon(c, Math.round(W * (kind === "world" ? 0.82 : 0.2)), Math.round(H * 0.2), Math.max(5, Math.round(H * 0.1)));

  // thin dark clouds
  [[0.55, 0.22, 22], [0.3, 0.36, 16], [0.75, 0.4, 20]].forEach(([cx, cy, cw]) => { px(c, W * cx, H * cy, cw, 1, "rgba(20,20,70,.55)"); px(c, W * cx + 3, H * cy + 1, cw - 8, 1, "rgba(20,20,70,.4)"); });

  // far hills
  for (let x = 0; x < W; x++) {
    const y = groundTop - 9 - Math.sin(x * 0.06) * 4 - Math.sin(x * 0.17 + 1) * 2;
    px(c, x, y, 1, groundTop - y, "#1a1e5c");
    px(c, x, y, 1, 1, "#272c7a");
  }
  if (kind !== "world") castle(c, Math.round(W * 0.6), groundTop - 8, Math.round(Math.max(24, W * 0.2)), Math.round(Math.max(16, H * 0.3)));
  else castle(c, Math.round(W * 0.12), groundTop - 8, Math.round(Math.max(18, W * 0.14)), Math.round(Math.max(12, H * 0.22)));

  // mid forest
  for (let x = 2; x < W; x += 5 + Math.floor(r() * 4)) pine(c, x, groundTop - 3, 11 + Math.floor(r() * 8), 0);
  for (let x = 4; x < W; x += 8 + Math.floor(r() * 6)) pine(c, x, groundTop - 1, 16 + Math.floor(r() * 8), 1);

  ground(c, W, H, groundTop, r, kind === "hero" || kind === "level");

  if (kind === "world") {
    const hs = Math.max(1, Math.min(2, W / 120)), hx = Math.round(W * 0.5);
    house(c, hx, groundTop, hs, opts.houseTier ?? 2);
    decor(c, opts.decor ?? [], hx, groundTop, hs);
  }
  if (kind === "hero" || kind === "night") {
    if (W > 90) house(c, Math.round(W * 0.66), groundTop, Math.max(0.8, Math.min(1.5, W / 150)), 1);
  }
  // foreground pines framing the scene
  pine(c, Math.round(W * 0.05), groundTop + 2, Math.round(H * 0.5), 2);
  pine(c, Math.round(W * 0.94), groundTop + 2, Math.round(H * 0.45), 2);
  if (kind === "world") { pine(c, Math.round(W * 0.78), groundTop + 1, Math.round(H * 0.34), 2); pine(c, Math.round(W * 0.22), groundTop + 1, Math.round(H * 0.3), 2); }

  fireflies(c, W, H, r);

  if (kind === "level") {
    const g = c.createRadialGradient(W * 0.5, H * 0.55, 2, W * 0.5, H * 0.55, H * 0.55);
    g.addColorStop(0, "rgba(255,220,120,.45)"); g.addColorStop(1, "rgba(255,220,120,0)");
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  }

  if (opts.hero) {
    const s = opts.heroScale ?? 1;
    const hw = opts.hero.width * s, hh = opts.hero.height * s;
    const hx = kind === "level" ? W / 2 - hw / 2 : Math.round(W * (kind === "hero" ? 0.26 : 0.2));
    const base = kind === "hero" || kind === "level" ? groundTop - Math.round(H * (kind === "level" ? 0 : 0.07)) + 2 : groundTop + 2;
    px(c, hx + hw * 0.1, base - 1, hw * 0.8, 2, "rgba(0,0,0,.3)");
    c.drawImage(opts.hero, hx, base - hh, hw, hh);
  }
}
