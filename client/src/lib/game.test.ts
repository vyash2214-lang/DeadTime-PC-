import { describe, expect, it } from "vitest";
import {
  BOSSES, battleAct, buy, buyDecoration, bossDanger, canClaimDaily, claimDaily, completeFocus, completeQuest, createCharacter, derive, equip, migrate, newGame, autoFight as autoFightBot,
  nodeStatus, rollover, saveQuest, sell, startBattle, unequip, unlockNode, upgradeHouse, upgradeSkill, useScroll, validateName, xpForLevel, GEAR_BY_ID,
  type BattleAction, type Battle, type Game,
} from "./game";

const seeded = (seed = 1) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const autoFight = (g: Game, id: string, r: () => number) => autoFightBot(g, id, r);
const D1 = "2026-03-10", D2 = "2026-03-11", D4 = "2026-03-14";

describe("new account", () => {
  it("starts at level 1 with an empty xp bar and no fake progress", () => {
    const g = newGame(D1);
    expect(g.profile.level).toBe(1); expect(g.profile.xp).toBe(0); expect(g.profile.totalXp).toBe(0);
    expect(g.profile.streak).toBe(0); expect(g.daily.completed).toBe(0); expect(g.created).toBe(false);
    expect(g.quests.every(q => !q.completed)).toBe(true);
  });
  it("validates character names", () => {
    expect(validateName("A").ok).toBe(false);
    expect(validateName("x".repeat(15)).ok).toBe(false);
    expect(validateName("<b>hi</b>").ok).toBe(false);
    const v = validateName("  Ari   the  Bold "); expect(v.ok && v.name).toBe("Ari the Bold");
    const r = createCharacter(newGame(D1), "Ari", "#4a7ad8"); expect(r.ok && r.g.profile.name).toBe("Ari"); expect(r.ok && r.g.created).toBe(true);
  });
  it("migrates saved data and rejects foreign shapes", () => {
    expect(migrate({ v: 1 })).toBeNull(); expect(migrate(null)).toBeNull();
    const g = newGame(D1); g.profile.level = 4; expect(migrate(JSON.parse(JSON.stringify(g)))!.profile.level).toBe(4);
  });
});

describe("quests, xp and levels", () => {
  it("completing a quest awards xp/gold/key once and levels up with a skill point", () => {
    let g = newGame(D1);
    const r = completeQuest(g, "starter-pushups", D1); g = r.g;
    expect(g.profile.totalCompleted).toBe(1); expect(g.profile.xp).toBeGreaterThan(0); expect(g.profile.keys).toBe(4);
    const again = completeQuest(g, "starter-pushups", D1); expect(again.g.profile.totalCompleted).toBe(1);
    expect(g.achievements).toContain("first-quest");
    let lv = newGame(D1); lv.profile.xp = xpForLevel(1) - 1;
    const up = completeQuest(lv, "starter-read", D1); expect(up.g.profile.level).toBe(2); expect(up.g.profile.skillPoints).toBe(1); expect(up.levels.length).toBe(1);
  });
  it("counts the streak once per day, grows on consecutive days, and breaks on a gap", () => {
    let g = newGame(D1);
    g = completeQuest(g, "starter-read", D1).g; g = completeQuest(g, "starter-friend", D1).g; expect(g.profile.streak).toBe(1);
    g = rollover(g, D2); g = completeQuest(saveQuest(g, { name: "n", category: "Other", difficulty: "Easy", minutes: 5, xp: 20 }), g.quests.at(-1)?.id ?? "", D2).g;
    const withNew = saveQuest(g, { name: "two", category: "Other", difficulty: "Easy", minutes: 5, xp: 20 }, undefined, D2);
    g = completeQuest(withNew, withNew.quests.at(-1)!.id, D2).g; expect(g.profile.streak).toBe(2);
    expect(rollover(g, D4).profile.streak).toBe(0);
  });
  it("reopens daily-repeat quests on a new day but not one-off quests", () => {
    let g = saveQuest(newGame(D1), { name: "Stretch", category: "Strength", difficulty: "Easy", minutes: 5, xp: 20, repeat: "daily" });
    const id = g.quests.at(-1)!.id;
    g = completeQuest(g, id, D1).g; g = completeQuest(g, "starter-read", D1).g;
    g = rollover(g, D2);
    expect(g.quests.find(q => q.id === id)!.completed).toBe(false);
    expect(g.quests.find(q => q.id === "starter-read")!.completed).toBe(true);
    expect(g.daily.completed).toBe(0);
  });
  it("focus sessions grant xp", () => { const g = completeFocus(newGame(D1)).g; expect(g.profile.focusSessions).toBe(1); expect(g.profile.xp).toBe(25); });
});

describe("skills and the skill tree", () => {
  it("spends skill points and applies the bonus", () => {
    const g0 = newGame(D1); g0.profile.skillPoints = 2;
    const a = derive(g0).atk, g1 = upgradeSkill(g0, "strength").g;
    expect(g1.profile.skillPoints).toBe(1); expect(derive(g1).atk).toBeGreaterThan(a);
    expect(upgradeSkill(newGame(D1), "social").g.skills.social).toBe(0);
  });
  it("gates tree nodes by level, prerequisites and gems", () => {
    const g = newGame(D1);
    expect(nodeStatus(g, "power").reason).toContain("level 2");
    g.profile.level = 2; expect(nodeStatus(g, "power").state).toBe("available");
    const r = unlockNode(g, "power"); expect(r.g.tree).toContain("power"); expect(r.g.profile.gems).toBe(1);
    expect(derive(r.g).atk).toBe(derive(g).atk + 6);
    expect(nodeStatus(r.g, "juggernaut").reason).toContain("Iron Defense");
    expect(unlockNode(r.g, "read").g.tree.includes("read")).toBe(false);
  });
});

describe("items, shop and daily reward", () => {
  it("buys, equips (swapping), unequips and sells gear", () => {
    let g = newGame(D1); g.profile.gold = 1000;
    g = buy(g, "iron_blade").g; expect(g.bag.iron_blade).toBe(1); expect(g.profile.gold).toBeLessThan(1000);
    expect(buy(g, "iron_blade").g.profile.gold).toBe(g.profile.gold);
    const atk = derive(g).atk; g = equip(g, "iron_blade").g;
    expect(g.equipment.weapon).toBe("iron_blade"); expect(g.bag.bronze_sword).toBe(1); expect(derive(g).atk).toBeGreaterThan(atk);
    const gold = g.profile.gold; g = sell(g, "bronze_sword").g; expect(g.profile.gold).toBeGreaterThan(gold);
    g = unequip(g, "weapon").g; expect(g.equipment.weapon).toBeNull(); expect(g.bag.iron_blade).toBe(1);
  });
  it("cannot buy without gold; keys cap; wisdom scroll gives xp", () => {
    const poor = newGame(D1); poor.profile.gold = 1; expect(buy(poor, "moonsteel_blade").g.bag.moonsteel_blade).toBe(undefined);
    let g = newGame(D1); g.profile.gold = 5000; g.bag.xp_scroll = 1; g = useScroll(g).g; expect(g.profile.xp).toBeGreaterThan(0);
    g = buy(g, "xp_scroll").g; expect(g.bag.xp_scroll).toBe(1);
  });
  it("daily reward claims once a day and cycles the 7-day streak", () => {
    let g = newGame(D1); expect(canClaimDaily(g, D1)).toBe(true);
    g = claimDaily(g, D1).g; expect(canClaimDaily(g, D1)).toBe(false); expect(g.profile.dailyStreak).toBe(1); expect(g.profile.keys).toBe(4);
    g = claimDaily(g, D2).g; expect(g.profile.dailyStreak).toBe(2);
    g = claimDaily(g, D4).g; expect(g.profile.dailyStreak).toBe(1);
    for (let i = 0; i < 6; i++) { const day = `2026-04-${String(10 + i).padStart(2, "0")}`; g = claimDaily(g, day, seeded(3)).g; }
    expect(g.profile.dailyStreak).toBe(6);
    g = claimDaily(g, "2026-04-16", seeded(3)).g; expect(g.profile.dailyStreak).toBe(7); expect(g.profile.gems).toBeGreaterThan(4);
  });
  it("upgrades the house and places decorations using materials", () => {
    let g = newGame(D1); g.materials.wood = 100; g.materials.stone = 100; g.profile.gold = 1000;
    g = upgradeHouse(g).g; expect(g.profile.houseTier).toBe(2);
    g = buyDecoration(g, "torch").g; expect(g.decorations).toContain("torch"); expect(g.materials.wood).toBeLessThan(100);
    expect(buyDecoration(g, "torch").g.materials.wood).toBe(g.materials.wood);
    expect(upgradeHouse(newGame(D1)).g.profile.houseTier).toBe(1);
  });
});

describe("boss battles", () => {
  it("locks bosses by level and requires a key", () => {
    const g = newGame(D1);
    const locked = startBattle(g, "shadow_knight"); expect(locked.ok).toBe(false);
    const noKey = newGame(D1); noKey.profile.keys = 0; expect(startBattle(noKey, "slime_king").ok).toBe(false);
    const ok = startBattle(g, "slime_king"); expect(ok.ok && ok.g.profile.keys).toBe(2);
  });
  it("cooldowns, guard and potions behave", () => {
    const s = startBattle(newGame(D1), "slime_king"); if (!s.ok) throw new Error("x");
    let r = battleAct(s.g, s.battle, "power", seeded(2)); expect(r.battle.cdPower).toBeGreaterThan(0);
    const blocked = battleAct(r.g, r.battle, "power", seeded(2)); expect(blocked.error).toContain("recharges");
    const hurt = { ...r.battle, hp: 10 }; r = battleAct(r.g, hurt, "potion_small", seeded(2)); expect(r.battle.hp).toBeGreaterThan(30); expect(r.g.bag.potion_small).toBe(1);
    expect(battleAct(r.g, r.battle, "potion_large", seeded(2)).error).toContain("no");
  });
  it("a fresh level-1 hero can beat the Slime King and gets loot + first clear", () => {
    let wins = 0, g = newGame(D1);
    for (let i = 0; i < 20; i++) { const { b } = autoFight(newGame(D1), "slime_king", seeded(i + 1)); if (b.over === "win") wins++; }
    expect(wins).toBeGreaterThanOrEqual(15);
    const { g: after, b } = autoFight(g, "slime_king", seeded(7));
    if (b.over === "win") { expect(after.bosses.slime_king.wins).toBe(1); expect(after.profile.gold).toBeGreaterThan(g.profile.gold); expect(b.rewards!.firstClear).toBe(true); expect(after.achievements).toContain("dungeon-slayer"); }
  });
  it("every boss is beatable at its recommended level with period gear, and deadly far below it", () => {
    const kit: Record<string, { level: number; gear: Record<string, string>; skill: number }> = {
      slime_king: { level: 1, gear: {}, skill: 0 },
      bone_warden: { level: 5, gear: { weapon: "iron_blade", armor: "leather_vest", helmet: "iron_cap" }, skill: 0 },
      shadow_knight: { level: 9, gear: { weapon: "moonsteel_blade", armor: "moonplate", helmet: "iron_cap", boots: "skystep_boots", gloves: "wayfinder_gloves" }, skill: 1 },
      crystal_dragon: { level: 14, gear: { weapon: "shadow_edge", armor: "moonplate", helmet: "starfall_helm", boots: "shadow_greaves", gloves: "bone_gauntlets", shield: "aegis_buckler", accessory: "bone_amulet" }, skill: 2 },
      void_lich: { level: 19, gear: { weapon: "dragon_fang", armor: "void_mail", helmet: "starfall_helm", boots: "shadow_greaves", gloves: "bone_gauntlets", shield: "crystal_aegis", accessory: "void_pendant" }, skill: 3 },
    };
    for (const boss of BOSSES) {
      const k = kit[boss.id]; let wins = 0; const N = 25;
      for (let i = 0; i < N; i++) {
        const g = newGame(D1); g.profile.level = k.level; g.profile.keys = 5;
        Object.assign(g.equipment, k.gear); for (const key of Object.keys(g.skills)) (g.skills as any)[key] = k.skill; g.stats.strength = 5 + k.level; g.stats.intelligence = 5 + k.level; g.stats.discipline = 5 + k.level;
        g.bag = { potion_small: 2, potion_large: 1, antidote: 1 };
        if (autoFight(g, boss.id, seeded(i * 7 + 3)).b.over === "win") wins++;
      }
      console.log(`    ${boss.name.padEnd(15)} L${String(k.level).padEnd(2)} win rate ${Math.round((wins / N) * 100)}%  (${bossDanger(Object.assign(newGame(D1), { profile: { ...newGame(D1).profile, level: k.level }, equipment: { ...newGame(D1).equipment, ...k.gear } }), boss)})`);
      expect(wins / N).toBeGreaterThanOrEqual(0.6);
    }
    const weak = newGame(D1); weak.profile.level = 1; weak.profile.keys = 5;
    let beat = 0; for (let i = 0; i < 10; i++) { const w = newGame(D1); w.profile.level = 18; w.profile.keys = 5; if (autoFight(w, "void_lich", seeded(i + 40)).b.over === "win") beat++; }
    expect(beat).toBeLessThanOrEqual(2);
  });
  it("losing keeps your progress", () => {
    const g = newGame(D1); g.profile.level = 18; g.profile.keys = 3; const before = JSON.stringify({ q: g.quests, lvl: g.profile.level });
    const { g: after, b } = autoFight(g, "void_lich", seeded(5));
    expect(b.over).toBe("lose"); expect(JSON.stringify({ q: after.quests, lvl: after.profile.level })).toBe(before); expect(after.bosses.void_lich.losses).toBe(1);
  });
  it("loot drops are real gear that can be equipped", () => {
    let found = 0;
    for (let i = 0; i < 30 && !found; i++) { const g = newGame(D1); const { g: a, b } = autoFight(g, "slime_king", seeded(i + 100)); if (b.over === "win" && b.rewards!.items.some(id => GEAR_BY_ID[id])) { found = 1; const id = b.rewards!.items.find(x => GEAR_BY_ID[x])!; expect(a.bag[id]).toBeGreaterThan(0); expect(equip(a, id).g.equipment[GEAR_BY_ID[id].slot]).toBe(id); } }
    expect(found).toBe(1);
  });
});
