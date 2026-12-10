import { Check, Hammer, LockKeyhole, TreePine } from "lucide-react";
import { PixelIcon, PixelScene, heroOptionsFromGame } from "@/components/pixel";
import { upgradeHouse } from "@/lib/game";
import { MAX_HOUSE_TIER, houseCost } from "@/lib/rpg";
import { ProgressBar, SectionHeader, TopBar, type Ctx } from "./shared";

export function WorldScreen({ c }: { c: Ctx }) {
  const { g } = c, p = g.profile, maxed = p.houseTier >= MAX_HOUSE_TIER, cost = houseCost(p.houseTier);
  const can = !maxed && g.materials.wood >= cost.wood && g.materials.stone >= cost.stone && p.gold >= cost.gold;
  const realms = [
    { name: "Moonlit Vale", note: "Your home realm", ok: true },
    { name: "Starfall Meadow", note: "House tier 3", ok: p.houseTier >= 3 },
    { name: "Ancient Summit", note: "Reach level 20", ok: p.level >= 20 },
  ];
  return <>
    <TopBar title="Your World" onBack={() => c.go("home")} c={c} />
    <div className="world-large"><PixelScene kind="world" hero={heroOptionsFromGame(g)} scale={3} houseTier={p.houseTier} decor={g.decorations} className="world-bg" />
      <div className="world-large-copy"><span className="eyebrow">THE MOONLIT VALE · TIER {p.houseTier}</span><h2>{maxed ? "A grand estate." : "A grander home awaits."}</h2></div></div>
    <div className="world-progress"><div><span>House upgrades</span><strong>{p.houseTier} / {MAX_HOUSE_TIER}</strong></div><ProgressBar value={p.houseTier} max={MAX_HOUSE_TIER} tone="green" /></div>
    <div className="world-bonus"><span>+{Math.round(c.d.goldMult * 100 - 100)}% gold</span><span>+{Math.round((c.d.xpAll - 1) * 100)}% XP</span><span>{g.decorations.length}/4 decor</span></div>
    {!maxed && <div className="upgrade-cost" aria-label="Upgrade cost"><span className={g.materials.wood >= cost.wood ? "ok" : ""}><PixelIcon name="log" scale={1.5} /> {g.materials.wood}/{cost.wood}</span><span className={g.materials.stone >= cost.stone ? "ok" : ""}><PixelIcon name="stone" scale={1.5} /> {g.materials.stone}/{cost.stone}</span><span className={p.gold >= cost.gold ? "ok" : ""}><PixelIcon name="coin" scale={1.5} /> {p.gold}/{cost.gold}</span></div>}
    <div className="world-actions"><button className="primary-cta" disabled={!can} onClick={() => c.apply(upgradeHouse(g))}><Hammer size={16} /> {maxed ? "Fully upgraded" : "Upgrade House"}</button><button className="outline-cta" onClick={() => c.go("inventory")}><TreePine size={16} /> Place Decor</button></div>
    <div className="world-unlocks"><SectionHeader title="Realm unlocks" />{realms.map(r => <div className="unlock-row" key={r.name}><span className={`unlock-dot ${r.ok ? "unlocked" : ""}`}>{r.ok ? <Check size={12} /> : <LockKeyhole size={12} />}</span><div><strong>{r.name}</strong><small>{r.note}</small></div></div>)}</div>
  </>;
}
