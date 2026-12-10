/** Static RPG content: items, bosses, skills, skill-tree, achievements, shop, daily rewards. */
import type { IconName } from "./icons";

export type Slot = "weapon" | "armor" | "helmet" | "gloves" | "boots" | "shield" | "accessory";
export const SLOTS: Slot[] = ["helmet", "armor", "gloves", "boots", "weapon", "shield", "accessory"];
export type Rarity = "common" | "uncommon" | "rare" | "epic" | "legendary";
export const RARITY_COLOR: Record<Rarity, string> = { common: "#aab6d4", uncommon: "#5fe08a", rare: "#5aa9ff", epic: "#c07bff", legendary: "#ffb840" };
export const RARITY_ORDER: Rarity[] = ["common", "uncommon", "rare", "epic", "legendary"];

export type ItemStats = { atk?: number; def?: number; hp?: number; crit?: number; luck?: number };
export type GearItem = {
  id: string; name: string; slot: Slot; rarity: Rarity; icon: IconName; stats: ItemStats; price: number; desc: string;
  /** how the item changes the hero sprite */
  look?: "plate" | "helm" | "moonsteel";
};

const g = (id: string, name: string, slot: Slot, rarity: Rarity, icon: IconName, stats: ItemStats, price: number, desc: string, look?: GearItem["look"]): GearItem => ({ id, name, slot, rarity, icon, stats, price, desc, look });

export const GEAR: GearItem[] = [
  g("bronze_sword", "Bronze Sword", "weapon", "common", "sword", { atk: 5 }, 40, "A trusty starter blade."),
  g("iron_blade", "Iron Blade", "weapon", "uncommon", "sword", { atk: 10 }, 180, "Forged in the Vale smithy."),
  g("moonsteel_blade", "Moonsteel Blade", "weapon", "rare", "sword", { atk: 17, crit: 3 }, 520, "Glows softly under moonlight.", "moonsteel"),
  g("shadow_edge", "Shadow Edge", "weapon", "epic", "sword", { atk: 27, crit: 8 }, 0, "Drips with stolen darkness.", "moonsteel"),
  g("dragon_fang", "Dragon Fang", "weapon", "legendary", "sword", { atk: 40, crit: 12 }, 0, "Torn from a crystal dragon.", "moonsteel"),

  g("moonlit_tunic", "Moonlit Tunic", "armor", "common", "armor", { def: 4 }, 40, "Soft cloth woven with silver thread."),
  g("leather_vest", "Leather Vest", "armor", "uncommon", "armor", { def: 8, hp: 12 }, 190, "Tough hide, light on the shoulders."),
  g("moonplate", "Moonplate Armor", "armor", "rare", "armor", { def: 15, hp: 25 }, 560, "Polished plate that never rusts.", "plate"),
  g("void_mail", "Void Mail", "armor", "epic", "armor", { def: 23, hp: 40 }, 0, "Absorbs a little of every blow.", "plate"),
  g("crystal_plate", "Crystal Plate", "armor", "legendary", "armor", { def: 32, hp: 60 }, 0, "Grown, not forged.", "plate"),

  g("apprentice_hood", "Apprentice Hood", "helmet", "common", "helmet", { def: 2 }, 30, "Keeps the night chill out."),
  g("iron_cap", "Iron Cap", "helmet", "uncommon", "helmet", { def: 5 }, 150, "Dented but dependable.", "helm"),
  g("starfall_helm", "Starfall Helm", "helmet", "rare", "helmet", { def: 9, hp: 12 }, 430, "Set with a fallen star.", "helm"),
  g("lich_crown", "Lich Crown", "helmet", "epic", "helmet", { def: 10, luck: 6, crit: 3 }, 0, "Whispers secrets in your sleep.", "helm"),

  g("worn_gloves", "Worn Gloves", "gloves", "common", "gloves", { atk: 1, def: 1 }, 25, "Stitched many times over."),
  g("wayfinder_gloves", "Wayfinder Gloves", "gloves", "uncommon", "gloves", { atk: 3, def: 2 }, 140, "Never lose your grip."),
  g("bone_gauntlets", "Bone Gauntlets", "gloves", "rare", "gloves", { atk: 7, def: 4 }, 0, "Carved from a Warden's arms."),

  g("trail_boots", "Trail Boots", "boots", "common", "boots", { def: 2 }, 30, "Broken in on a hundred roads."),
  g("skystep_boots", "Skystep Boots", "boots", "uncommon", "boots", { def: 3, luck: 3 }, 160, "Light as a feather."),
  g("shadow_greaves", "Shadow Greaves", "boots", "epic", "boots", { def: 9, crit: 5 }, 0, "Silent as a held breath."),

  g("wooden_shield", "Wooden Shield", "shield", "common", "shield", { def: 4 }, 60, "Splintered, but it works."),
  g("aegis_buckler", "Aegis Buckler", "shield", "rare", "shield", { def: 11 }, 480, "Deflects more than blows."),
  g("crystal_aegis", "Crystal Aegis", "shield", "epic", "shield", { def: 18, hp: 30 }, 0, "Refracts attacks into light."),

  g("slime_ring", "Slime Ring", "accessory", "common", "gem", { hp: 15 }, 0, "Squishy, oddly comforting."),
  g("focus_charm", "Focus Charm", "accessory", "uncommon", "amulet", { luck: 5, crit: 2 }, 210, "Sharpens the mind."),
  g("bone_amulet", "Bone Amulet", "accessory", "rare", "amulet", { crit: 8, hp: 15 }, 0, "Rattles when danger is near."),
  g("void_pendant", "Void Pendant", "accessory", "epic", "amulet", { atk: 9, crit: 9 }, 0, "A little piece of nothing."),
  g("dragon_heart", "Dragon Heart", "accessory", "legendary", "gem", { hp: 70, atk: 12 }, 0, "Still warm."),
];
export const GEAR_BY_ID: Record<string, GearItem> = Object.fromEntries(GEAR.map(i => [i.id, i]));

export type Consumable = { id: string; name: string; icon: IconName; price: number; desc: string; heal?: number; cure?: boolean; xp?: number; key?: number };
export const CONSUMABLES: Consumable[] = [
  { id: "potion_small", name: "Small Potion", icon: "potion", price: 25, heal: 45, desc: "Restores 45 HP in battle." },
  { id: "potion_large", name: "Grand Potion", icon: "potion", price: 70, heal: 120, desc: "Restores 120 HP in battle." },
  { id: "antidote", name: "Antidote", icon: "flask", price: 35, heal: 20, cure: true, desc: "Cures poison, restores 20 HP." },
  { id: "xp_scroll", name: "Wisdom Scroll", icon: "scroll", price: 140, xp: 150, desc: "Read it to gain 150 XP." },
  { id: "dungeon_key", name: "Dungeon Key", icon: "lock", price: 45, key: 1, desc: "Adds 1 key for boss fights." },
];
export const CONSUMABLE_BY_ID: Record<string, Consumable> = Object.fromEntries(CONSUMABLES.map(c => [c.id, c]));
export const itemName = (id: string) => GEAR_BY_ID[id]?.name ?? CONSUMABLE_BY_ID[id]?.name ?? id;

/* ------------------------------ bosses ------------------------------ */
export type MoveKind = "hit" | "heavy" | "poison" | "heal" | "shield" | "drain";
export type BossMove = { name: string; kind: MoveKind; mult: number };
export type Boss = {
  id: string; name: string; title: string; place: string; minLevel: number; hp: number; atk: number; def: number;
  sprite: "slime" | "skeleton" | "knight" | "dragon" | "lich";
  moves: BossMove[]; loot: { id: string; chance: number }[]; gold: [number, number]; xp: number; firstClearGems: number; flavor: string;
};

const RAW_BOSSES: Boss[] = [
  { id: "slime_king", name: "Slime King", title: "Ruler of the Burrow", place: "Meadow Burrow", minLevel: 1, hp: 150, atk: 9, def: 1, sprite: "slime", gold: [25, 45], xp: 70, firstClearGems: 1,
    flavor: "Wobbles menacingly. Mostly harmless. Mostly.",
    moves: [{ name: "Gloop", kind: "hit", mult: 1 }, { name: "Gloop", kind: "hit", mult: 1 }, { name: "Goo Slam", kind: "heavy", mult: 1.7 }],
    loot: [{ id: "slime_ring", chance: 0.3 }, { id: "worn_gloves", chance: 0.3 }, { id: "wooden_shield", chance: 0.2 }, { id: "iron_cap", chance: 0.12 }] },
  { id: "bone_warden", name: "Bone Warden", title: "Keeper of the Crypt", place: "Sunken Crypt", minLevel: 4, hp: 560, atk: 19, def: 4, sprite: "skeleton", gold: [55, 95], xp: 160, firstClearGems: 2,
    flavor: "Its jaw clatters a lullaby for the unwary.",
    moves: [{ name: "Bone Slash", kind: "hit", mult: 1 }, { name: "Rattling Curse", kind: "poison", mult: 0.6 }, { name: "Bone Rush", kind: "heavy", mult: 1.9 }],
    loot: [{ id: "iron_blade", chance: 0.3 }, { id: "leather_vest", chance: 0.3 }, { id: "wayfinder_gloves", chance: 0.25 }, { id: "bone_gauntlets", chance: 0.14 }, { id: "bone_amulet", chance: 0.1 }] },
  { id: "shadow_knight", name: "Shadow Knight", title: "Blade of the Abyss", place: "Abyssal Gate", minLevel: 8, hp: 1150, atk: 31, def: 9, sprite: "knight", gold: [110, 180], xp: 330, firstClearGems: 3,
    flavor: "Armor full of nothing, and it still hits hard.",
    moves: [{ name: "Dark Slash", kind: "hit", mult: 1 }, { name: "Shadow Ward", kind: "shield", mult: 0 }, { name: "Void Cleave", kind: "heavy", mult: 2.1 }],
    loot: [{ id: "moonsteel_blade", chance: 0.2 }, { id: "moonplate", chance: 0.14 }, { id: "skystep_boots", chance: 0.25 }, { id: "shadow_edge", chance: 0.1 }, { id: "shadow_greaves", chance: 0.1 }, { id: "aegis_buckler", chance: 0.1 }] },
  { id: "crystal_dragon", name: "Crystal Dragon", title: "Terror of the Citadel", place: "Crystal Citadel", minLevel: 13, hp: 2000, atk: 44, def: 15, sprite: "dragon", gold: [220, 340], xp: 620, firstClearGems: 4,
    flavor: "Every scale is a mirror. Every mirror is a threat.",
    moves: [{ name: "Claw Swipe", kind: "hit", mult: 1 }, { name: "Shard Breath", kind: "poison", mult: 0.9 }, { name: "Crystal Guard", kind: "shield", mult: 0 }, { name: "Shard Storm", kind: "heavy", mult: 2.3 }],
    loot: [{ id: "crystal_aegis", chance: 0.16 }, { id: "void_mail", chance: 0.1 }, { id: "starfall_helm", chance: 0.2 }, { id: "dragon_fang", chance: 0.06 }, { id: "crystal_plate", chance: 0.06 }, { id: "dragon_heart", chance: 0.05 }] },
  { id: "void_lich", name: "Void Lich", title: "Eater of Hours", place: "Void Sanctum", minLevel: 18, hp: 3200, atk: 58, def: 22, sprite: "lich", gold: [380, 560], xp: 1100, firstClearGems: 6,
    flavor: "It has all the time in the world. You do not.",
    moves: [{ name: "Soul Bolt", kind: "hit", mult: 1 }, { name: "Life Drain", kind: "drain", mult: 0.9 }, { name: "Withering Hex", kind: "poison", mult: 1 }, { name: "Soul Rend", kind: "heavy", mult: 2.5 }],
    loot: [{ id: "lich_crown", chance: 0.2 }, { id: "void_pendant", chance: 0.16 }, { id: "void_mail", chance: 0.18 }, { id: "dragon_fang", chance: 0.07 }, { id: "dragon_heart", chance: 0.07 }, { id: "crystal_plate", chance: 0.07 }] },
];
/** Difficulty pass (tuned with the boss simulations in game.test.ts). The Slime King stays gentle. */
const TUNE: [number, number][] = [[1, 1], [1.35, 1.25], [1.3, 1.2], [1.1, 1.05], [1.05, 1.05]];
export const BOSSES: Boss[] = RAW_BOSSES.map((b, i) => ({ ...b, hp: Math.round(b.hp * TUNE[i][0]), atk: Math.round(b.atk * TUNE[i][1]) }));
export const BOSS_BY_ID: Record<string, Boss> = Object.fromEntries(BOSSES.map(b => [b.id, b]));

/* ------------------------------ skills ------------------------------ */
export type SkillKey = "intelligence" | "strength" | "social" | "creativity" | "discipline";
export const SKILLS: { key: SkillKey; name: string; desc: string; max: number }[] = [
  { key: "intelligence", name: "Intelligence", desc: "+10% XP from IQ quests, +8% Arcane Burst damage per level.", max: 10 },
  { key: "strength", name: "Strength", desc: "+10% combat damage and +2 attack per level.", max: 10 },
  { key: "social", name: "Social", desc: "+10% XP from Social quests, 3% cheaper shop per level.", max: 10 },
  { key: "creativity", name: "Creativity", desc: "+10% gold and materials from quests per level.", max: 10 },
  { key: "discipline", name: "Discipline", desc: "+10% streak bonus and +8 max HP per level.", max: 10 },
];

export type TreeNode = { id: string; branch: "int" | "strength" | "social"; label: string; desc: string; icon: IconName; cost: number; minLevel: number; requires: string[]; pos: [number, number] };
const T = (id: string, branch: TreeNode["branch"], label: string, desc: string, icon: IconName, cost: number, minLevel: number, requires: string[], pos: [number, number]): TreeNode => ({ id, branch, label, desc, icon, cost, minLevel, requires, pos });
export const TREE: TreeNode[] = [
  T("int-core", "int", "Intelligence", "The path of the scholar. Starts unlocked.", "brain", 0, 1, [], [1, 0]),
  T("read", "int", "Reading Mastery", "+10% XP from Intelligence quests.", "book", 2, 2, ["int-core"], [0, 1]),
  T("code", "int", "Code Mastery", "+15% XP from coding, learning and study quests.", "scroll", 3, 4, ["int-core"], [1, 1]),
  T("research", "int", "Research", "+4% crit chance and +5 luck.", "crystal", 3, 5, ["int-core"], [2, 1]),
  T("advanced", "int", "Advanced Knowledge", "+25% Arcane Burst damage.", "star", 5, 8, ["code"], [1, 2]),
  T("strength-core", "strength", "Strength", "The path of the warrior. Starts unlocked.", "dumbbell", 0, 1, [], [1, 0]),
  T("power", "strength", "Power Training", "+6 attack.", "sword", 2, 2, ["strength-core"], [0, 1]),
  T("defense", "strength", "Iron Defense", "+6 defense.", "shield", 3, 4, ["strength-core"], [1, 1]),
  T("endurance", "strength", "Endurance", "+40 max HP.", "potion", 3, 5, ["strength-core"], [2, 1]),
  T("juggernaut", "strength", "Juggernaut", "+10% combat damage and +10 attack.", "armor", 5, 8, ["defense"], [1, 2]),
  T("social-core", "social", "Social", "The path of the diplomat. Starts unlocked.", "people", 0, 1, [], [1, 0]),
  T("ally", "social", "Allyship", "+10% XP from Social quests.", "people", 2, 2, ["social-core"], [0, 1]),
  T("leader", "social", "Leadership", "+5% XP from every quest.", "banner", 3, 4, ["social-core"], [1, 1]),
  T("network", "social", "Network", "+10% gold from everything.", "coin", 3, 5, ["social-core"], [2, 1]),
  T("community", "social", "Community Hero", "Daily reward gives +1 key; shop 10% cheaper.", "chest", 5, 8, ["leader"], [1, 2]),
];
export const TREE_BY_ID: Record<string, TreeNode> = Object.fromEntries(TREE.map(n => [n.id, n]));
export const TREE_START = TREE.filter(n => n.cost === 0).map(n => n.id);

/* ------------------------------ daily reward ------------------------------ */
export type DailyReward = { day: number; label: string; gold?: number; gems?: number; keys?: number; item?: string; count?: number; chest?: boolean };
export const DAILY_REWARDS: DailyReward[] = [
  { day: 1, label: "30 gold", gold: 30 },
  { day: 2, label: "Small Potion x2", item: "potion_small", count: 2 },
  { day: 3, label: "1 key + 40 gold", keys: 1, gold: 40 },
  { day: 4, label: "Antidote + 60 gold", item: "antidote", count: 1, gold: 60 },
  { day: 5, label: "2 keys", keys: 2 },
  { day: 6, label: "Grand Potion + 80 gold", item: "potion_large", count: 1, gold: 80 },
  { day: 7, label: "2 gems + treasure chest", gems: 2, chest: true },
];

/* ------------------------------ world ------------------------------ */
export const DECORATIONS: { id: string; name: string; cost: number; icon: IconName; desc: string }[] = [
  { id: "torch", name: "Ember Torch", cost: 8, icon: "torch", desc: "Warm light. +1% XP." },
  { id: "banner", name: "Royal Banner", cost: 14, icon: "banner", desc: "Fly your colours. +1% XP." },
  { id: "garden", name: "Moon Garden", cost: 18, icon: "plant", desc: "Glowing flowers. +1% XP." },
  { id: "chest", name: "Treasure Chest", cost: 22, icon: "chest", desc: "Stores your riches. +1% XP." },
];
export const MAX_HOUSE_TIER = 5;
export const houseCost = (tier: number) => ({ wood: 10 + tier * 8, stone: 5 + tier * 4, gold: 40 * tier });

/* ------------------------------ achievements ------------------------------ */
export type Achievement = { id: string; name: string; desc: string; icon: IconName; reward: { xp?: number; gold?: number; gems?: number; item?: string } };
export const ACHIEVEMENTS: Achievement[] = [
  { id: "first-quest", name: "First Quest", desc: "Complete your first quest.", icon: "scroll", reward: { gold: 20 } },
  { id: "bookworm", name: "Bookworm", desc: "Complete 10 Intelligence quests.", icon: "book", reward: { xp: 80, gems: 1 } },
  { id: "warrior", name: "Warrior", desc: "Complete 10 Strength quests.", icon: "dumbbell", reward: { xp: 80, gems: 1 } },
  { id: "socialite", name: "Socialite", desc: "Complete 10 Social quests.", icon: "people", reward: { xp: 80, gems: 1 } },
  { id: "dedicated", name: "Dedicated", desc: "Complete 30 quests.", icon: "star", reward: { gold: 150, item: "xp_scroll" } },
  { id: "consistency", name: "Consistency", desc: "Reach a 7-day quest streak.", icon: "torch", reward: { gems: 2, gold: 100 } },
  { id: "focus-master", name: "Focus Master", desc: "Finish 20 focus sessions.", icon: "tomato", reward: { xp: 200, gold: 100 } },
  { id: "adventurer", name: "Adventurer", desc: "Reach level 10.", icon: "boots", reward: { gems: 2, gold: 150 } },
  { id: "dungeon-slayer", name: "Dungeon Slayer", desc: "Defeat your first boss.", icon: "sword", reward: { gold: 100, item: "potion_large" } },
  { id: "boss-hunter", name: "Boss Hunter", desc: "Defeat 3 different bosses.", icon: "crystal", reward: { gems: 3 } },
  { id: "legend", name: "Legend", desc: "Defeat every boss.", icon: "chest", reward: { gems: 8, gold: 1000 } },
  { id: "builder", name: "Builder", desc: "Upgrade your house to tier 3.", icon: "log", reward: { gold: 120, gems: 1 } },
  { id: "collector", name: "Collector", desc: "Own 10 different pieces of gear.", icon: "armor", reward: { gold: 200 } },
  { id: "treasure", name: "Treasure!", desc: "Own a legendary item.", icon: "gem", reward: { gems: 3, xp: 300 } },
];
