import { useState } from "react";
import { Check } from "lucide-react";
import { PixelIcon } from "@/components/pixel";
import { bagCount, buy, buyDecoration, equip, priceOf, sell, SELL_VALUE, shopGear, useScroll } from "@/lib/game";
import { CONSUMABLES, DECORATIONS, GEAR, GEAR_BY_ID } from "@/lib/rpg";
import { ItemCard, StatChip, TopBar, type Ctx } from "./shared";

type Tab = "Resources" | "Bag" | "Shop" | "Decor";

export function InventoryScreen({ c }: { c: Ctx }) {
  const { g } = c, p = g.profile;
  const [tab, setTab] = useState<Tab>("Resources");
  const gearInBag = GEAR.filter(i => bagCount(g, i.id) > 0);
  const owned = (id: string) => bagCount(g, id) > 0 || Object.values(g.equipment).includes(id);
  const res = [
    { name: "Wood", value: g.materials.wood, icon: "log" as const }, { name: "Stone", value: g.materials.stone, icon: "stone" as const }, { name: "Crystals", value: g.materials.crystals, icon: "crystal" as const },
    { name: "Gold coins", value: p.gold, icon: "coin" as const }, { name: "Gems", value: p.gems, icon: "gem" as const }, { name: "Dungeon keys", value: `${p.keys}/10`, icon: "lock" as const },
  ];
  return <>
    <TopBar title="Inventory" c={c} />
    <div className="inventory-summary"><div><span className="eyebrow">ADVENTURE PACK</span><h2>Gathered for the journey.</h2></div><StatChip icon={<PixelIcon name="coin" scale={1} />} value={p.gold} title="Gold" /></div>
    <div className="tabs four" role="tablist">{(["Resources", "Bag", "Shop", "Decor"] as Tab[]).map(t => <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? "active" : ""} onClick={() => setTab(t)}>{t}</button>)}</div>

    {tab === "Resources" && <>
      <div className="resource-grid">{res.map(r => <div className="resource-card" key={r.name}><span className="resource-icon"><PixelIcon name={r.icon} scale={3} /></span><strong>{r.value}</strong><small>{r.name}</small></div>)}</div>
      <div className="loot-note"><PixelIcon name="chest" scale={2} /><span><b>Keep questing.</b> Every quest gives wood, stone and a dungeon key. Bosses drop gear, crystals and gems.</span></div>
    </>}

    {tab === "Bag" && <div className="item-list">
      {gearInBag.length === 0 && <div className="empty-note">No spare gear. Defeat bosses or visit the shop to find some.</div>}
      {gearInBag.map(i => <ItemCard key={i.id} item={i}>
        <button className="mini-btn go" onClick={() => c.apply(equip(g, i.id))}>Equip</button>
        <button className="mini-btn" onClick={() => c.apply(sell(g, i.id))}>Sell {SELL_VALUE[i.rarity]}</button>
      </ItemCard>)}
      <h3 className="list-sub">Consumables</h3>
      {CONSUMABLES.filter(k => bagCount(g, k.id) > 0).map(k => <div className="item-card consumable" key={k.id}><span className="item-icon"><PixelIcon name={k.icon} scale={2.5} /></span><span className="item-body"><strong>{k.name} <em className="count">x{bagCount(g, k.id)}</em></strong><small>{k.desc}</small></span>{k.id === "xp_scroll" && <span className="item-actions"><button className="mini-btn go" onClick={() => c.apply(useScroll(g))}>Read</button></span>}</div>)}
      {CONSUMABLES.every(k => bagCount(g, k.id) === 0) && <div className="empty-note">No potions. Buy some in the shop before your next boss.</div>}
    </div>}

    {tab === "Shop" && <div className="item-list">
      <h3 className="list-sub">Supplies</h3>
      {CONSUMABLES.map(k => { const cost = priceOf(g, k.price); return <div className="item-card consumable" key={k.id}><span className="item-icon"><PixelIcon name={k.icon} scale={2.5} /></span><span className="item-body"><strong>{k.name}</strong><small>{k.desc}</small></span><span className="item-actions"><button className="mini-btn go" disabled={p.gold < cost} onClick={() => c.apply(buy(g, k.id))}><PixelIcon name="coin" scale={1} /> {cost}</button></span></div>; })}
      <h3 className="list-sub">Gear</h3>
      {shopGear().sort((a, b) => a.price - b.price).map(i => { const cost = priceOf(g, i.price), has = owned(i.id); return <ItemCard key={i.id} item={i}>{has ? <span className="owned-tag"><Check size={12} /> Owned</span> : <button className="mini-btn go" disabled={p.gold < cost} onClick={() => c.apply(buy(g, i.id))}><PixelIcon name="coin" scale={1} /> {cost}</button>}</ItemCard>; })}
      <p className="helper-copy">Epic and legendary gear only drops from bosses. Social skill and Community Hero make the shop cheaper.</p>
    </div>}

    {tab === "Decor" && <div className="decoration-list">{DECORATIONS.map(d => { const has = g.decorations.includes(d.id); return <div className="decoration-row" key={d.id}><span className="decoration-icon"><PixelIcon name={d.icon} scale={2.5} /></span><div><strong>{d.name}</strong><small>{d.desc}</small></div><button className="small-buy" disabled={!has && g.materials.wood < d.cost} onClick={() => c.apply(buyDecoration(g, d.id))}>{has ? <Check size={14} /> : <><PixelIcon name="log" scale={1} /> {d.cost}</>}</button></div>; })}</div>}
  </>;
}
void GEAR_BY_ID;
