import { useState } from "react";
import { Check, Pencil } from "lucide-react";
import { PixelHero, PixelIcon, PixelScene, heroOptionsFromGame } from "@/components/pixel";
import { CAPE_COLORS, bagCount, equip, unequip, validateName, xpForLevel } from "@/lib/game";
import { ACHIEVEMENTS, GEAR, RARITY_COLOR, SKILLS, SLOTS, type Slot } from "@/lib/rpg";
import { ItemCard, ProgressBar, TopBar, itemById, type Ctx } from "./shared";

type Tab = "Gear" | "Stats" | "Customize" | "Trophies";
const SLOT_ICON: Record<Slot, "helmet" | "armor" | "gloves" | "boots" | "sword" | "shield" | "amulet"> = { helmet: "helmet", armor: "armor", gloves: "gloves", boots: "boots", weapon: "sword", shield: "shield", accessory: "amulet" };

export function AvatarScreen({ c }: { c: Ctx }) {
  const { g, d } = c, p = g.profile;
  const [tab, setTab] = useState<Tab>("Gear");
  const [slot, setSlot] = useState<Slot | null>(null);
  const [name, setName] = useState(p.name);
  const [nameError, setNameError] = useState("");
  const hero = heroOptionsFromGame(g);
  const power = d.atk + d.def + Math.round(d.maxHp / 5);
  const options = slot ? GEAR.filter(i => i.slot === slot && bagCount(g, i.id) > 0) : [];

  const rename = () => {
    const v = validateName(name);
    if (!v.ok) { setNameError(v.error); return; }
    setNameError("");
    c.set({ ...g, profile: { ...p, name: v.name } });
    c.notify(`You are now known as ${v.name}.`);
  };

  return <>
    <TopBar title="Avatar" c={c} />
    <div className="avatar-hero-panel">
      <PixelScene kind="hero" scale={3} className="avatar-bg" />
      <div className="avatar-stage"><PixelHero options={hero} scale={6} className="avatar-large" /></div>
      <div className="avatar-summary">
        <div className="level-badge">Lv.{p.level}</div>
        <div className="avatar-stat-grid">
          <span><PixelIcon name="potion" scale={1} /> {d.maxHp} HP</span>
          <span><PixelIcon name="sword" scale={1} /> {d.atk} ATK</span>
          <span><PixelIcon name="shield" scale={1} /> {d.def} DEF</span>
          <span><PixelIcon name="star" scale={1} outline={false} /> {d.crit}% CRIT</span>
        </div>
      </div>
      <div className="avatar-nameplate"><h2>{p.name}</h2><p>{p.title} · Power {power}</p></div>
    </div>
    <div className="xp-under"><ProgressBar value={p.xp} max={xpForLevel(p.level)} tone="gold" label="Experience" /><small>{p.xp} / {xpForLevel(p.level)} XP</small></div>

    <div className="tabs four" role="tablist">{(["Gear", "Stats", "Customize", "Trophies"] as Tab[]).map(t => <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? "active" : ""} onClick={() => setTab(t)}>{t}</button>)}</div>

    {tab === "Gear" && <>
      <div className="equipment-grid">{SLOTS.map(s => { const it = itemById(g.equipment[s]); return <button key={s} className={`equipment-slot ${it ? "equipped" : ""} ${slot === s ? "picked" : ""}`} style={it ? { ["--rc" as string]: RARITY_COLOR[it.rarity] } : undefined} onClick={() => setSlot(slot === s ? null : s)} aria-label={`${s}: ${it?.name ?? "empty"}`}><span><PixelIcon name={it?.icon ?? SLOT_ICON[s]} scale={2.5} className={it ? "" : "ghost"} /></span><small>{it?.name ?? s}</small></button>; })}</div>
      {slot && <div className="item-list slot-picker">
        <h3 className="list-sub">{slot}</h3>
        {itemById(g.equipment[slot]) && <ItemCard item={itemById(g.equipment[slot])!} selected><button className="mini-btn" onClick={() => { c.apply(unequip(g, slot)); }}>Unequip</button></ItemCard>}
        {options.map(i => <ItemCard key={i.id} item={i}><button className="mini-btn go" onClick={() => c.apply(equip(g, i.id))}>Equip</button></ItemCard>)}
        {options.length === 0 && <div className="empty-note">No spare {slot} gear. Bosses and the shop have more.</div>}
      </div>}
      {!slot && <div className="gear-upgrade-note"><span>Tap a slot to swap gear</span><span>Gear: <b>+{c.d.atk - (6 + p.level * 2)} ATK</b> · <b>+{c.d.def - (2 + p.level)} DEF</b></span></div>}
    </>}

    {tab === "Stats" && <div className="stat-sheet">
      {SKILLS.map(s => <div key={s.key}><span>{s.name}</span><b>{g.stats[s.key]}</b><ProgressBar value={g.stats[s.key]} max={Math.max(20, g.stats[s.key])} tone="purple" label={s.name} /></div>)}
      <div><span>Skill ranks invested</span><b>{Object.values(g.skills).reduce((a, b) => a + b, 0)}</b></div>
      <div><span>Luck</span><b>{d.luck}</b></div>
      <div><span>Dodge</span><b>{d.dodge}%</b></div>
      <div><span>Quests completed</span><b>{p.totalCompleted}</b></div>
      <div><span>Total XP earned</span><b>{p.totalXp}</b></div>
      <div><span>Focus sessions</span><b>{p.focusSessions}</b></div>
      <div><span>Best streak</span><b>{p.bestStreak} days</b></div>
      <div><span>XP bonus (all)</span><b>+{Math.round((d.xpAll - 1) * 100)}%</b></div>
      <div><span>Gold bonus</span><b>+{Math.round((d.goldMult - 1) * 100)}%</b></div>
    </div>}

    {tab === "Customize" && <div className="customize-card">
      <label className="field-label" htmlFor="rename">Character name</label>
      <div className="rename-row"><input id="rename" value={name} maxLength={14} onChange={e => { setName(e.target.value); setNameError(""); }} onKeyDown={e => { if (e.key === "Enter") rename(); }} /><button className="mini-btn go" onClick={rename} disabled={name.trim() === p.name}><Pencil size={13} /> Save</button></div>
      {nameError && <p className="auth-error" role="alert">{nameError}</p>}
      <label className="field-label">Cape colour</label>
      <div className="color-swatches">{CAPE_COLORS.map(color => <button key={color} style={{ background: color }} className={p.capeColor === color ? "active" : ""} aria-label={`Cape ${color}`} onClick={() => c.set({ ...g, profile: { ...p, capeColor: color } })}>{p.capeColor === color && <Check size={13} />}</button>)}</div>
    </div>}

    {tab === "Trophies" && <div className="trophy-list">
      <p className="helper-copy">{g.achievements.length} / {ACHIEVEMENTS.length} unlocked</p>
      {ACHIEVEMENTS.map(a => { const done = g.achievements.includes(a.id); const r = a.reward; return <div key={a.id} className={`trophy ${done ? "done" : ""}`}><span className="trophy-icon"><PixelIcon name={a.icon} scale={2.5} className={done ? "" : "ghost"} /></span><div><strong>{a.name}</strong><small>{a.desc}</small><em>{[r.xp && `${r.xp} XP`, r.gold && `${r.gold} gold`, r.gems && `${r.gems} gems`, r.item && "item"].filter(Boolean).join(" · ")}</em></div>{done && <Check size={16} className="trophy-check" />}</div>; })}
    </div>}
  </>;
}
