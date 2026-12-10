/**
 * DeadTime game engine — pure, side-effect-free functions over a serialisable `Game` object.
 * The UI calls these and stores the result; tests can drive whole playthroughs without a browser.
 */
import {
  ACHIEVEMENTS, BOSSES, BOSS_BY_ID, CONSUMABLES, CONSUMABLE_BY_ID, DAILY_REWARDS, DECORATIONS, GEAR, GEAR_BY_ID, MAX_HOUSE_TIER, RARITY_ORDER,
  SKILLS, SLOTS, TREE_BY_ID, TREE_START, houseCost, itemName,
  type Boss, type GearItem, type Rarity, type SkillKey, type Slot,
} from "./rpg";

export type Category = "Intelligence" | "Strength" | "Social" | "Other";
export type Difficulty = "Easy" | "Medium" | "Hard";
export type TimerMode = "Focus" | "Short Break" | "Long Break";
export const TIMER_SECONDS: Record<TimerMode, number> = { Focus: 25 * 60, "Short Break": 5 * 60, "Long Break": 15 * 60 };

export type Quest = {
  id: string; name: string; category: Category; difficulty: Difficulty; minutes: number; xp: number;
  completed: boolean; cancelled?: boolean; createdAt: string; completedAt?: string; repeat?: "daily";
};
export type Stats = Record<SkillKey, number>;

export type Game = {
  v: 2;
  created: boolean;
  introSeen: boolean;
  profile: {
    name: string; title: string; level: number; xp: number; totalXp: number; skillPoints: number;
    streak: number; bestStreak: number; lastQuestDate: string; totalCompleted: number;
    counts: Record<Category, number>;
    gold: number; gems: number; keys: number; houseTier: number; focusSessions: number;
    capeColor: string; dailyStreak: number; lastDailyClaim: string; createdAt: string;
  };
  stats: Stats;
  skills: Stats;
  tree: string[];
  quests: Quest[];
  bag: Record<string, number>;
  equipment: Record<Slot, string | null>;
  materials: { wood: number; stone: number; crystals: number };
  decorations: string[];
  achievements: string[];
  bosses: Record<string, { wins: number; losses: number }>;
  timer: { mode: TimerMode; remaining: number; running: boolean; endAt: number | null };
  daily: { date: string; completed: number; xp: number };
};

export type Result = { g: Game; msgs: string[]; levels: number[]; unlocked: string[] };

/* ------------------------------ helpers ------------------------------ */
export const todayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
export const uid = () => Math.random().toString(36).slice(2, 10);
export const xpForLevel = (level: number) => 80 + level * 40;
export const KEY_CAP = 10;
export const CAPE_COLORS = ["#c93a52", "#4a7ad8", "#3fae7a", "#9a5de0", "#e0a030", "#e0e6f5"];

const titleFor = (level: number) => level < 3 ? "Novice Adventurer" : level < 6 ? "Apprentice" : level < 10 ? "Journeyman" : level < 15 ? "Rising Hero" : level < 20 ? "Veteran" : "Legend";
const empty = (): Result["levels"] => [];
const clone = <T,>(v: T): T => structuredClone(v);

export function validateName(raw: string): { ok: true; name: string } | { ok: false; error: string } {
  const name = raw.replace(/\s+/g, " ").trim();
  if (name.length < 2) return { ok: false, error: "Names need at least 2 characters." };
  if (name.length > 14) return { ok: false, error: "Keep it to 14 characters or fewer." };
  if (!/^[\p{L}\p{N} '_-]+$/u.test(name)) return { ok: false, error: "Use letters, numbers, spaces, ' - or _ only." };
  return { ok: true, name };
}

/* ------------------------------ new game ------------------------------ */
export function newGame(today = todayKey()): Game {
  const mk = (id: string, name: string, category: Category, difficulty: Difficulty, minutes: number, xp: number): Quest => ({ id, name, category, difficulty, minutes, xp, completed: false, createdAt: today });
  return {
    v: 2, created: false, introSeen: false,
    profile: {
      name: "Hero", title: titleFor(1), level: 1, xp: 0, totalXp: 0, skillPoints: 0, streak: 0, bestStreak: 0, lastQuestDate: "", totalCompleted: 0,
      counts: { Intelligence: 0, Strength: 0, Social: 0, Other: 0 }, gold: 60, gems: 3, keys: 3, houseTier: 1, focusSessions: 0,
      capeColor: CAPE_COLORS[0], dailyStreak: 0, lastDailyClaim: "", createdAt: today,
    },
    stats: { intelligence: 5, strength: 5, social: 5, creativity: 5, discipline: 5 },
    skills: { intelligence: 0, strength: 0, social: 0, creativity: 0, discipline: 0 },
    tree: [...TREE_START],
    quests: [
      mk("starter-read", "Read 10 pages of a book", "Intelligence", "Easy", 15, 30),
      mk("starter-pushups", "Do 20 push-ups", "Strength", "Medium", 10, 60),
      mk("starter-friend", "Talk to a friend", "Social", "Easy", 10, 20),
    ],
    bag: { potion_small: 2 },
    equipment: { weapon: "bronze_sword", armor: "moonlit_tunic", helmet: null, gloves: null, boots: "trail_boots", shield: null, accessory: null },
    materials: { wood: 5, stone: 3, crystals: 0 },
    decorations: [], achievements: [], bosses: {},
    timer: { mode: "Focus", remaining: TIMER_SECONDS.Focus, running: false, endAt: null },
    daily: { date: today, completed: 0, xp: 0 },
  };
}

export function createCharacter(g: Game, rawName: string, cape: string): { ok: true; g: Game } | { ok: false; error: string } {
  const v = validateName(rawName);
  if (!v.ok) return v;
  const next = clone(g);
  next.profile.name = v.name; next.profile.capeColor = CAPE_COLORS.includes(cape) ? cape : CAPE_COLORS[0]; next.created = true;
  return { ok: true, g: next };
}

/** Bring a stored object up to the current shape (missing fields get defaults). Returns null for unusable data. */
export function migrate(raw: unknown, today = todayKey()): Game | null {
  if (!raw || typeof raw !== "object" || (raw as Game).v !== 2) return null;
  const r = raw as Partial<Game>;
  const base = newGame(today);
  return {
    ...base, ...r, v: 2,
    profile: { ...base.profile, ...r.profile, counts: { ...base.profile.counts, ...r.profile?.counts } },
    stats: { ...base.stats, ...r.stats }, skills: { ...base.skills, ...r.skills },
    tree: Array.from(new Set([...TREE_START, ...(r.tree ?? [])])),
    quests: Array.isArray(r.quests) ? r.quests : base.quests,
    bag: { ...(r.bag ?? base.bag) }, equipment: { ...base.equipment, ...r.equipment },
    materials: { ...base.materials, ...r.materials }, decorations: r.decorations ?? [], achievements: r.achievements ?? [], bosses: r.bosses ?? {},
    timer: { ...base.timer, ...r.timer }, daily: { ...base.daily, ...r.daily },
  } as Game;
}

/* ------------------------------ derived stats ------------------------------ */
const CODE_RE = /code|coding|program|python|javascript|typescript|study|learn|read|book|course|homework/i;

export function gearTotals(g: Pick<Game, "equipment">) {
  const t = { atk: 0, def: 0, hp: 0, crit: 0, luck: 0 };
  for (const slot of SLOTS) { const it = GEAR_BY_ID[g.equipment[slot] ?? ""]; if (it) for (const k of Object.keys(t) as (keyof typeof t)[]) t[k] += it.stats[k] ?? 0; }
  return t;
}

export function derive(g: Game) {
  const gear = gearTotals(g), s = g.skills, has = (id: string) => g.tree.includes(id), level = g.profile.level;
  const luck = gear.luck + (has("research") ? 5 : 0) + Math.floor(g.stats.intelligence / 5);
  const goldMult = 1 + 0.1 * s.creativity + (has("network") ? 0.1 : 0) + 0.03 * (g.profile.houseTier - 1);
  const xpAll = 1 + (has("leader") ? 0.05 : 0) + 0.01 * g.decorations.length;
  return {
    maxHp: 90 + level * 10 + gear.hp + s.discipline * 8 + (has("endurance") ? 40 : 0),
    atk: 6 + level * 2 + Math.floor(g.stats.strength * 0.8) + gear.atk + s.strength * 2 + (has("power") ? 6 : 0) + (has("juggernaut") ? 10 : 0),
    def: 2 + level + Math.floor(g.stats.discipline * 0.5) + gear.def + (has("defense") ? 6 : 0),
    crit: Math.min(60, 5 + gear.crit + (has("research") ? 4 : 0) + Math.floor(luck / 3)),
    dodge: Math.min(20, Math.floor(luck / 2)),
    luck, goldMult, xpAll,
    dmgMult: 1 + 0.1 * s.strength + (has("juggernaut") ? 0.1 : 0),
    burstMult: 1 + 0.08 * s.intelligence + (has("advanced") ? 0.25 : 0),
    shopMult: Math.max(0.5, 1 - 0.03 * s.social - (has("community") ? 0.1 : 0)),
    streakBonus: Math.min(0.2, g.profile.streak * 0.02) * (1 + 0.1 * s.discipline),
    xpFor(q: Pick<Quest, "category" | "name" | "xp">) {
      let m = xpAll;
      if (q.category === "Intelligence") m *= 1 + 0.1 * s.intelligence + (has("read") ? 0.1 : 0) + (has("code") && CODE_RE.test(q.name) ? 0.15 : 0);
      if (q.category === "Social") m *= 1 + 0.1 * s.social + (has("ally") ? 0.1 : 0);
      return Math.round(q.xp * m * (1 + Math.min(0.2, g.profile.streak * 0.02) * (1 + 0.1 * s.discipline)));
    },
  };
}
export type Derived = ReturnType<typeof derive>;

/* ------------------------------ xp / levels / achievements ------------------------------ */
function gainXpInPlace(g: Game, amount: number, msgs: string[], levels: number[]) {
  const p = g.profile;
  p.xp += amount; p.totalXp += amount;
  while (p.xp >= xpForLevel(p.level)) {
    p.xp -= xpForLevel(p.level); p.level += 1; p.skillPoints += 1; p.gold += 10 * p.level; p.title = titleFor(p.level);
    if (p.level % 3 === 0) p.gems += 1;
    levels.push(p.level);
    msgs.push(`Level up! You are now level ${p.level}.`);
  }
}

function ownedGear(g: Game): Set<string> {
  const set = new Set<string>();
  for (const [id, n] of Object.entries(g.bag)) if (n > 0 && GEAR_BY_ID[id]) set.add(id);
  for (const slot of SLOTS) if (g.equipment[slot]) set.add(g.equipment[slot]!);
  return set;
}

function achievementMet(g: Game, id: string): boolean {
  const p = g.profile, wins = Object.values(g.bosses).filter(b => b.wins > 0).length, owned = ownedGear(g);
  switch (id) {
    case "first-quest": return p.totalCompleted >= 1;
    case "bookworm": return p.counts.Intelligence >= 10;
    case "warrior": return p.counts.Strength >= 10;
    case "socialite": return p.counts.Social >= 10;
    case "dedicated": return p.totalCompleted >= 30;
    case "consistency": return p.bestStreak >= 7;
    case "focus-master": return p.focusSessions >= 20;
    case "adventurer": return p.level >= 10;
    case "dungeon-slayer": return wins >= 1;
    case "boss-hunter": return wins >= 3;
    case "legend": return wins >= BOSSES.length;
    case "builder": return p.houseTier >= 3;
    case "collector": return owned.size >= 10;
    case "treasure": return [...owned].some(i => GEAR_BY_ID[i].rarity === "legendary");
    default: return false;
  }
}

function grantItem(g: Game, id: string, n = 1) { g.bag[id] = (g.bag[id] ?? 0) + n; }

/** Unlock any achievements now satisfied (rewards can chain). Mutates `g`. */
function settleInPlace(g: Game, msgs: string[], levels: number[], unlocked: string[]) {
  for (let pass = 0; pass < 5; pass++) {
    let any = false;
    for (const a of ACHIEVEMENTS) {
      if (g.achievements.includes(a.id) || !achievementMet(g, a.id)) continue;
      g.achievements.push(a.id); unlocked.push(a.id); any = true;
      msgs.push(`Trophy unlocked: ${a.name}!`);
      if (a.reward.gold) g.profile.gold += a.reward.gold;
      if (a.reward.gems) g.profile.gems += a.reward.gems;
      if (a.reward.item) grantItem(g, a.reward.item);
      if (a.reward.xp) gainXpInPlace(g, a.reward.xp, msgs, levels);
    }
    if (!any) break;
  }
}

function finish(g: Game, msgs: string[] = [], levels: number[] = empty()): Result {
  const unlocked: string[] = [];
  settleInPlace(g, msgs, levels, unlocked);
  return { g, msgs, levels, unlocked };
}

/* ------------------------------ day rollover ------------------------------ */
export function rollover(g0: Game, today = todayKey()): Game {
  const lapsed = !!g0.profile.lastQuestDate && g0.profile.streak > 0 && daysBetween(g0.profile.lastQuestDate, today) > 1;
  if (g0.daily.date === today && !lapsed) return g0;
  const g = clone(g0);
  if (g.daily.date !== today) {
    g.daily = { date: today, completed: 0, xp: 0 };
    g.quests = g.quests.map(q => q.repeat === "daily" && q.completed ? { ...q, completed: false, completedAt: undefined } : q);
  }
  if (g.profile.lastQuestDate && daysBetween(g.profile.lastQuestDate, today) > 1) g.profile.streak = 0;
  return g;
}

/* ------------------------------ quests ------------------------------ */
export const questXp = (difficulty: Difficulty, minutes: number) => Math.round((20 + Math.floor(minutes / 5) * 5) * (difficulty === "Easy" ? 1 : difficulty === "Medium" ? 1.65 : 2.4));

export function saveQuest(g0: Game, data: Omit<Quest, "id" | "completed" | "createdAt">, editId?: string, today = todayKey()): Game {
  const g = clone(g0);
  const name = data.name.trim().slice(0, 80);
  if (!name) return g0;
  if (editId) g.quests = g.quests.map(q => q.id === editId ? { ...q, ...data, name } : q);
  else g.quests.push({ ...data, name, id: uid(), completed: false, createdAt: today });
  return g;
}
export const deleteQuest = (g0: Game, id: string): Game => ({ ...g0, quests: g0.quests.filter(q => q.id !== id) });
export const cancelQuest = (g0: Game, id: string): Game => ({ ...g0, quests: g0.quests.map(q => q.id === id && !q.completed ? { ...q, cancelled: true } : q) });

export function completeQuest(g0: Game, id: string, today = todayKey(), now = new Date()): Result {
  const q0 = g0.quests.find(q => q.id === id);
  if (!q0 || q0.completed || q0.cancelled) return { g: g0, msgs: [], levels: [], unlocked: [] };
  const g = clone(g0), p = g.profile, d = derive(g0), msgs: string[] = [], levels: number[] = [];
  // streak: one increment per calendar day
  if (p.lastQuestDate !== today) p.streak = p.lastQuestDate && daysBetween(p.lastQuestDate, today) === 1 ? p.streak + 1 : 1;
  p.lastQuestDate = today; p.bestStreak = Math.max(p.bestStreak, p.streak);
  const xp = derive({ ...g0, profile: { ...g0.profile, streak: p.streak } }).xpFor(q0);
  const gold = Math.ceil((q0.xp / 4) * d.goldMult);
  g.quests = g.quests.map(q => q.id === id ? { ...q, completed: true, completedAt: now.toISOString() } : q);
  p.totalCompleted += 1; p.counts[q0.category] += 1; p.gold += gold;
  g.stats[q0.category === "Intelligence" ? "intelligence" : q0.category === "Strength" ? "strength" : q0.category === "Social" ? "social" : "creativity"] += 1;
  g.materials.wood += 1 + Math.floor(g.skills.creativity / 3);
  g.materials.stone += q0.difficulty === "Hard" ? 2 : 1;
  const keyBefore = p.keys; p.keys = Math.min(KEY_CAP, p.keys + 1);
  g.daily.completed += 1; g.daily.xp += xp;
  msgs.push(`Quest complete! +${xp} XP, +${gold} gold${p.keys > keyBefore ? ", +1 key" : ""}.`);
  gainXpInPlace(g, xp, msgs, levels);
  return finish(g, msgs, levels);
}

export function completeFocus(g0: Game): Result {
  const g = clone(g0), msgs: string[] = [], levels: number[] = [];
  g.timer = { ...g.timer, remaining: 0, running: false, endAt: null };
  if (g.timer.mode === "Focus") {
    g.profile.focusSessions += 1; g.profile.gold += 8;
    gainXpInPlace(g, 25, msgs, levels);
    msgs.unshift("Focus session complete! +25 XP, +8 gold.");
  } else msgs.push(`${g.timer.mode} complete.`);
  return finish(g, msgs, levels);
}

/* ------------------------------ skills & tree ------------------------------ */
export function upgradeSkill(g0: Game, key: SkillKey): Result {
  const meta = SKILLS.find(s => s.key === key)!;
  if (g0.profile.skillPoints < 1) return { g: g0, msgs: ["Level up to earn a skill point."], levels: [], unlocked: [] };
  if (g0.skills[key] >= meta.max) return { g: g0, msgs: [`${meta.name} is already maxed.`], levels: [], unlocked: [] };
  const g = clone(g0);
  g.profile.skillPoints -= 1; g.skills[key] += 1; g.stats[key] += 2;
  return finish(g, [`${meta.name} is now level ${g.skills[key]}.`]);
}

export function nodeStatus(g: Game, id: string): { state: "unlocked" | "available" | "locked"; reason?: string } {
  const n = TREE_BY_ID[id];
  if (g.tree.includes(id)) return { state: "unlocked" };
  const missing = n.requires.find(r => !g.tree.includes(r));
  if (missing) return { state: "locked", reason: `Unlock ${TREE_BY_ID[missing].label} first.` };
  if (g.profile.level < n.minLevel) return { state: "locked", reason: `Reach level ${n.minLevel}.` };
  if (g.profile.gems < n.cost) return { state: "available", reason: `Needs ${n.cost} gems (you have ${g.profile.gems}).` };
  return { state: "available" };
}

export function unlockNode(g0: Game, id: string): Result {
  const st = nodeStatus(g0, id), n = TREE_BY_ID[id];
  if (st.state === "unlocked") return { g: g0, msgs: ["Already unlocked."], levels: [], unlocked: [] };
  if (st.reason) return { g: g0, msgs: [st.reason], levels: [], unlocked: [] };
  const g = clone(g0);
  g.profile.gems -= n.cost; g.tree.push(id);
  return finish(g, [`${n.label} unlocked!`]);
}

/* ------------------------------ items, shop, daily ------------------------------ */
export const SELL_VALUE: Record<Rarity, number> = { common: 10, uncommon: 40, rare: 110, epic: 260, legendary: 700 };
export const bagCount = (g: Game, id: string) => g.bag[id] ?? 0;

export function equip(g0: Game, id: string): Result {
  const it = GEAR_BY_ID[id];
  if (!it || bagCount(g0, id) < 1) return { g: g0, msgs: [], levels: [], unlocked: [] };
  const g = clone(g0), prev = g.equipment[it.slot];
  g.bag[id] -= 1; if (g.bag[id] <= 0) delete g.bag[id];
  if (prev) grantItem(g, prev);
  g.equipment[it.slot] = id;
  return finish(g, [`${it.name} equipped.`]);
}
export function unequip(g0: Game, slot: Slot): Result {
  const id = g0.equipment[slot];
  if (!id) return { g: g0, msgs: [], levels: [], unlocked: [] };
  const g = clone(g0); g.equipment[slot] = null; grantItem(g, id);
  return finish(g, [`${itemName(id)} unequipped.`]);
}
export function sell(g0: Game, id: string): Result {
  const it = GEAR_BY_ID[id];
  if (!it || bagCount(g0, id) < 1) return { g: g0, msgs: [], levels: [], unlocked: [] };
  const g = clone(g0), value = SELL_VALUE[it.rarity];
  g.bag[id] -= 1; if (g.bag[id] <= 0) delete g.bag[id];
  g.profile.gold += value;
  return finish(g, [`Sold ${it.name} for ${value} gold.`]);
}
export const priceOf = (g: Game, base: number) => Math.max(1, Math.round(base * derive(g).shopMult));
export const shopGear = (): GearItem[] => GEAR.filter(i => i.price > 0);

export function buy(g0: Game, id: string): Result {
  const gear = GEAR_BY_ID[id], con = CONSUMABLE_BY_ID[id], base = gear?.price ?? con?.price;
  if (!base) return { g: g0, msgs: [], levels: [], unlocked: [] };
  const cost = priceOf(g0, base);
  if (g0.profile.gold < cost) return { g: g0, msgs: [`You need ${cost} gold.`], levels: [], unlocked: [] };
  if (gear && ownedGear(g0).has(id)) return { g: g0, msgs: [`You already own ${gear.name}.`], levels: [], unlocked: [] };
  if (con?.key && g0.profile.keys >= KEY_CAP) return { g: g0, msgs: ["Your key ring is full."], levels: [], unlocked: [] };
  const g = clone(g0);
  g.profile.gold -= cost;
  if (con?.key) g.profile.keys += con.key; else grantItem(g, id);
  return finish(g, [`Bought ${gear?.name ?? con!.name} for ${cost} gold.`]);
}

export function useScroll(g0: Game): Result {
  if (bagCount(g0, "xp_scroll") < 1) return { g: g0, msgs: [], levels: [], unlocked: [] };
  const g = clone(g0), msgs: string[] = [], levels: number[] = [];
  g.bag.xp_scroll -= 1; if (g.bag.xp_scroll <= 0) delete g.bag.xp_scroll;
  gainXpInPlace(g, CONSUMABLE_BY_ID.xp_scroll.xp!, msgs, levels);
  msgs.unshift("You study the scroll. +150 XP.");
  return finish(g, msgs, levels);
}

export function pickLoot(rand: () => number, minRarity: Rarity = "uncommon"): string {
  const pool = GEAR.filter(i => RARITY_ORDER.indexOf(i.rarity) >= RARITY_ORDER.indexOf(minRarity) && RARITY_ORDER.indexOf(i.rarity) <= 2);
  return pool[Math.floor(rand() * pool.length)].id;
}

export const canClaimDaily = (g: Game, today = todayKey()) => g.profile.lastDailyClaim !== today;
export function nextDailyDay(g: Game, today = todayKey()) {
  const last = g.profile.lastDailyClaim;
  const streak = last && daysBetween(last, today) === 1 ? g.profile.dailyStreak + 1 : last === today ? g.profile.dailyStreak : 1;
  return ((Math.max(1, streak) - 1) % 7) + 1;
}

export function claimDaily(g0: Game, today = todayKey(), rand: () => number = Math.random): Result {
  if (!canClaimDaily(g0, today)) return { g: g0, msgs: ["Already claimed today."], levels: [], unlocked: [] };
  const last = g0.profile.lastDailyClaim, g = clone(g0);
  g.profile.dailyStreak = last && daysBetween(last, today) === 1 ? g.profile.dailyStreak + 1 : 1;
  g.profile.lastDailyClaim = today;
  const r = DAILY_REWARDS[((g.profile.dailyStreak - 1) % 7)], msgs = [`Day ${r.day} reward: ${r.label}.`];
  if (r.gold) g.profile.gold += r.gold;
  if (r.gems) g.profile.gems += r.gems;
  g.profile.keys = Math.min(KEY_CAP, g.profile.keys + 1 + (r.keys ?? 0) + (g.tree.includes("community") ? 1 : 0));
  if (r.item) grantItem(g, r.item, r.count ?? 1);
  if (r.chest) { const id = pickLoot(rand, "rare"); grantItem(g, id); msgs.push(`The chest held ${itemName(id)}!`); }
  return finish(g, msgs);
}

/* ------------------------------ world ------------------------------ */
export function upgradeHouse(g0: Game): Result {
  const tier = g0.profile.houseTier;
  if (tier >= MAX_HOUSE_TIER) return { g: g0, msgs: ["Your house is fully upgraded."], levels: [], unlocked: [] };
  const c = houseCost(tier);
  if (g0.materials.wood < c.wood || g0.materials.stone < c.stone || g0.profile.gold < c.gold) return { g: g0, msgs: [`Need ${c.wood} wood, ${c.stone} stone and ${c.gold} gold.`], levels: [], unlocked: [] };
  const g = clone(g0);
  g.materials.wood -= c.wood; g.materials.stone -= c.stone; g.profile.gold -= c.gold; g.profile.houseTier += 1;
  return finish(g, [`House upgraded to tier ${g.profile.houseTier}. Gold gain +3%.`]);
}
export function buyDecoration(g0: Game, id: string): Result {
  const d = DECORATIONS.find(x => x.id === id);
  if (!d) return { g: g0, msgs: [], levels: [], unlocked: [] };
  if (g0.decorations.includes(id)) return { g: g0, msgs: [`${d.name} is already placed.`], levels: [], unlocked: [] };
  if (g0.materials.wood < d.cost) return { g: g0, msgs: [`You need ${d.cost} wood.`], levels: [], unlocked: [] };
  const g = clone(g0); g.materials.wood -= d.cost; g.decorations.push(id);
  return finish(g, [`${d.name} placed in your world. +1% XP.`]);
}

/* ------------------------------ combat ------------------------------ */
export type BattleAction = "attack" | "guard" | "power" | "burst" | "potion_small" | "potion_large" | "antidote";
export type Fx = { target: "boss" | "player"; text: string; kind: "dmg" | "crit" | "heal" | "miss" | "poison" };
export type Rewards = { gold: number; xp: number; gems: number; crystals: number; items: string[]; firstClear: boolean };
export type Battle = {
  bossId: string; bossHp: number; bossMax: number; hp: number; maxHp: number; turn: number;
  cdPower: number; cdBurst: number; guard: boolean; poison: number; bossShield: boolean;
  log: string[]; fx: Fx[]; over: null | "win" | "lose"; rewards?: Rewards;
};
export const POWER_CD = 3, BURST_CD = 4;

export const bossUnlocked = (g: Game, b: Boss) => g.profile.level >= b.minLevel;
export const nextBossMove = (b: Battle) => { const boss = BOSS_BY_ID[b.bossId]; return boss.moves[b.turn % boss.moves.length]; };

export function startBattle(g0: Game, bossId: string): { ok: true; g: Game; battle: Battle } | { ok: false; error: string } {
  const boss = BOSS_BY_ID[bossId];
  if (!boss) return { ok: false, error: "Unknown boss." };
  if (!bossUnlocked(g0, boss)) return { ok: false, error: `Reach level ${boss.minLevel} to challenge ${boss.name}.` };
  if (g0.profile.keys < 1) return { ok: false, error: "You need a dungeon key. Complete a quest, claim your daily reward, or buy one." };
  const g = clone(g0), d = derive(g0);
  g.profile.keys -= 1;
  return { ok: true, g, battle: { bossId, bossHp: boss.hp, bossMax: boss.hp, hp: d.maxHp, maxHp: d.maxHp, turn: 0, cdPower: 0, cdBurst: 0, guard: false, poison: 0, bossShield: false, log: [`${boss.name} blocks your path!`], fx: [], over: null } };
}

const vary = (rand: () => number) => 0.9 + rand() * 0.2;

export function battleAct(g0: Game, b0: Battle, action: BattleAction, rand: () => number = Math.random): { g: Game; battle: Battle; error?: string } {
  if (b0.over) return { g: g0, battle: b0 };
  const boss = BOSS_BY_ID[b0.bossId], d = derive(g0), g = clone(g0), b: Battle = { ...b0, log: [...b0.log], fx: [] };
  const say = (t: string) => { b.log.push(t); if (b.log.length > 6) b.log.shift(); };
  const fail = (error: string) => ({ g: g0, battle: b0, error });

  const hitBoss = (raw: number, canCrit: boolean, label: string, pierce = false) => {
    const crit = canCrit && rand() * 100 < d.crit;
    let dmg = Math.round(raw * vary(rand) * (crit ? 1.75 : 1) - (pierce ? 0 : boss.def * 0.6));
    dmg = Math.max(1, dmg);
    if (b.bossShield) { dmg = Math.max(1, Math.round(dmg * 0.5)); b.bossShield = false; say(`${boss.name}'s ward absorbs half of it.`); }
    b.bossHp = Math.max(0, b.bossHp - dmg);
    b.fx.push({ target: "boss", text: `-${dmg}`, kind: crit ? "crit" : "dmg" });
    say(`${label} hits for ${dmg}${crit ? " (CRIT!)" : ""}.`);
  };

  // ---- player turn
  switch (action) {
    case "attack": hitBoss(d.atk * d.dmgMult, true, "Your strike"); break;
    case "power":
      if (b.cdPower > 0) return fail(`Power Strike recharges in ${b.cdPower} turn(s).`);
      hitBoss(d.atk * d.dmgMult * 2.2, true, "Power Strike"); b.cdPower = POWER_CD + 1; break;
    case "burst":
      if (b.cdBurst > 0) return fail(`Arcane Burst recharges in ${b.cdBurst} turn(s).`);
      hitBoss((d.atk * 0.5 + g.stats.intelligence * 2.5 + 30 + g.profile.level * 3) * d.burstMult, false, "Arcane Burst", true); b.cdBurst = BURST_CD + 1; break;
    case "guard": {
      b.guard = true; const heal = Math.round(b.maxHp * 0.06); b.hp = Math.min(b.maxHp, b.hp + heal);
      b.fx.push({ target: "player", text: `+${heal}`, kind: "heal" }); say(`You brace behind your guard (+${heal} HP).`); break;
    }
    default: {
      const con = CONSUMABLE_BY_ID[action];
      if (!con || (g.bag[action] ?? 0) < 1) return fail(`You have no ${con?.name ?? "item"}.`);
      g.bag[action] -= 1; if (g.bag[action] <= 0) delete g.bag[action];
      const heal = Math.min(con.heal ?? 0, b.maxHp - b.hp); b.hp += heal;
      if (con.cure) b.poison = 0;
      b.fx.push({ target: "player", text: `+${heal}`, kind: "heal" }); say(`You use a ${con.name}${con.cure ? " and cleanse the poison" : ""} (+${heal} HP).`);
    }
  }

  if (b.bossHp <= 0) return winBattle(g, b, boss, rand);

  // ---- boss turn
  const move = boss.moves[b.turn % boss.moves.length];
  const incoming = () => Math.max(1, Math.round(boss.atk * move.mult * vary(rand) - d.def * 0.5));
  const takeHit = (dmg: number) => {
    if (rand() * 100 < d.dodge) { b.fx.push({ target: "player", text: "Dodge!", kind: "miss" }); say("You dodge the attack!"); return 0; }
    if (b.guard) dmg = Math.max(1, Math.round(dmg * 0.5));
    b.hp = Math.max(0, b.hp - dmg); b.fx.push({ target: "player", text: `-${dmg}`, kind: "dmg" }); return dmg;
  };
  switch (move.kind) {
    case "hit": case "heavy": { const dealt = takeHit(incoming()); if (dealt) say(`${boss.name} uses ${move.name}: ${dealt} damage${b.guard ? " (guarded)" : ""}.`); break; }
    case "poison": { const dealt = takeHit(incoming()); if (dealt) { b.poison = 3; say(`${move.name} hits for ${dealt} and poisons you!`); b.fx.push({ target: "player", text: "Poisoned", kind: "poison" }); } break; }
    case "drain": { const dealt = takeHit(incoming()); if (dealt) { const heal = Math.round(dealt * 0.6); b.bossHp = Math.min(b.bossMax, b.bossHp + heal); say(`${move.name} drains ${dealt} HP and heals the ${boss.name}.`); b.fx.push({ target: "boss", text: `+${heal}`, kind: "heal" }); } break; }
    case "shield": b.bossShield = true; say(`${boss.name} casts ${move.name}. Its next hit taken is halved.`); break;
  }
  if (b.poison > 0 && b.hp > 0) { const tick = Math.max(1, Math.round(b.maxHp * 0.05)); b.hp = Math.max(0, b.hp - tick); b.poison -= 1; b.fx.push({ target: "player", text: `-${tick}`, kind: "poison" }); say(`Poison burns for ${tick}.`); }

  b.guard = false; b.turn += 1; b.cdPower = Math.max(0, b.cdPower - 1); b.cdBurst = Math.max(0, b.cdBurst - 1);
  if (b.hp <= 0) return loseBattle(g, b, boss);
  return { g, battle: b };
}

function loseBattle(g: Game, b: Battle, boss: Boss) {
  b.over = "lose"; b.hp = 0;
  const rec = (g.bosses[boss.id] ??= { wins: 0, losses: 0 }); rec.losses += 1;
  b.log.push("You collapse... but your quest progress is safe. Train and return stronger!");
  g.profile.gold += 5; // consolation
  return { g, battle: b };
}

function winBattle(g: Game, b: Battle, boss: Boss, rand: () => number) {
  const d = derive(g), msgs: string[] = [], levels: number[] = [];
  b.over = "win";
  const rec = (g.bosses[boss.id] ??= { wins: 0, losses: 0 });
  const firstClear = rec.wins === 0;
  rec.wins += 1;
  const gold = Math.round((boss.gold[0] + rand() * (boss.gold[1] - boss.gold[0])) * d.goldMult);
  const luckBoost = 1 + d.luck / 100;
  const items = boss.loot.filter(l => rand() < Math.min(0.95, l.chance * luckBoost)).map(l => l.id);
  if (rand() < 0.5) items.push("potion_small");
  const crystals = 1 + Math.floor(rand() * 3);
  const gems = firstClear ? boss.firstClearGems : 0;
  g.profile.gold += gold; g.profile.gems += gems; g.materials.crystals += crystals;
  items.forEach(i => grantItem(g, i));
  gainXpInPlace(g, boss.xp, msgs, levels);
  b.rewards = { gold, xp: boss.xp, gems, crystals, items, firstClear };
  b.log.push(`${boss.name} is defeated!`);
  const settled = finish(g, msgs, levels);
  b.fx.push({ target: "boss", text: "Defeated", kind: "dmg" });
  return { g: settled.g, battle: b };
}

/** A sensible bot (guards before heavy hits, uses skills, heals when low). Used for tests and the difficulty hint. */
export function autoFight(g0: Game, bossId: string, rand: () => number = Math.random) {
  const s = startBattle(g0, bossId);
  if (!s.ok) throw new Error(s.error);
  let g = s.g, b: Battle = s.battle, guard = 0;
  while (!b.over && guard++ < 200) {
    const next = nextBossMove(b);
    let act: BattleAction = "attack";
    if (b.hp < b.maxHp * 0.4 && (g.bag.potion_large ?? 0) > 0) act = "potion_large";
    else if (b.hp < b.maxHp * 0.45 && (g.bag.potion_small ?? 0) > 0) act = "potion_small";
    else if (b.poison > 0 && (g.bag.antidote ?? 0) > 0 && b.hp < b.maxHp * 0.6) act = "antidote";
    else if (next.kind === "heavy" && b.hp < b.maxHp * 0.85) act = "guard";
    else if (b.cdBurst === 0) act = "burst";
    else if (b.cdPower === 0) act = "power";
    const r = battleAct(g, b, act, rand); g = r.g; b = r.battle;
  }
  return { g, b };
}

/** Estimated chance a competent player wins right now (Monte-Carlo with the bot above, no potions assumed unless owned). */
export function winChance(g: Game, boss: Boss, runs = 14): number {
  const probe = clone(g); probe.profile.keys = 5;
  let seed = 12345, wins = 0;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < runs; i++) if (autoFight(probe, boss.id, rand).b.over === "win") wins++;
  return wins / runs;
}
export function bossDanger(g: Game, boss: Boss): "easy" | "fair" | "hard" | "deadly" {
  const w = winChance(g, boss);
  return w >= 0.85 ? "easy" : w >= 0.5 ? "fair" : w >= 0.15 ? "hard" : "deadly";
}

export { BOSSES, CONSUMABLES, DECORATIONS, GEAR, GEAR_BY_ID };
