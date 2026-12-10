import { useState } from "react";
import { ArrowRight, LockKeyhole, Sparkles } from "lucide-react";
import { PixelIcon, PixelScene, heroOptionsFromGame } from "@/components/pixel";
import { nodeStatus, unlockNode, upgradeSkill } from "@/lib/game";
import { SKILLS, TREE, TREE_BY_ID, type SkillKey } from "@/lib/rpg";
import type { IconName } from "@/lib/icons";
import { StatChip, TopBar, type Ctx } from "./shared";

const SKILL_ICON: Record<SkillKey, IconName> = { intelligence: "brain", strength: "dumbbell", social: "people", creativity: "flask", discipline: "star" };
const SKILL_TONE: Record<SkillKey, string> = { intelligence: "blue", strength: "red", social: "green", creativity: "purple", discipline: "gold" };

export function SkillsScreen({ c }: { c: Ctx }) {
  const { g } = c, p = g.profile;
  const [picked, setPicked] = useState<SkillKey>("intelligence");
  const meta = SKILLS.find(s => s.key === picked)!;
  const maxed = g.skills[picked] >= meta.max;
  return <>
    <TopBar title="Skills" c={c} />
    <div className="level-up-banner"><PixelScene kind="level" hero={heroOptionsFromGame(g)} scale={3} heroScale={1} className="level-scene" /><div className="level-copy"><span className="eyebrow">NEXT MILESTONE</span><h2>Lv.{p.level} <ArrowRight size={16} /> Lv.{p.level + 1}</h2><p>{p.skillPoints} skill point{p.skillPoints === 1 ? "" : "s"} available · choose a path</p></div><button onClick={() => c.go("tree")}><Sparkles size={15} /> Tree</button></div>
    <p className="helper-copy">Pick a skill, then invest a point. Each level boosts your real-life rewards and your battle power.</p>
    <div className="skill-list">{SKILLS.map(s => <button key={s.key} className={`skill-row ${SKILL_TONE[s.key]} ${picked === s.key ? "picked" : ""}`} onClick={() => setPicked(s.key)} aria-pressed={picked === s.key}>
      <span className="skill-icon"><PixelIcon name={SKILL_ICON[s.key]} scale={2} /></span>
      <span className="skill-copy"><strong>{s.name} <em>Lv.{g.skills[s.key]}/{s.max}</em></strong><small>{s.desc}</small></span>
      <span className="skill-pips">{Array.from({ length: s.max }, (_, i) => <i key={i} className={i < g.skills[s.key] ? "on" : ""} />)}</span>
    </button>)}</div>
    <button className="primary-cta wide-cta" disabled={p.skillPoints < 1 || maxed} onClick={() => c.apply(upgradeSkill(g, picked))}>
      {p.skillPoints < 1 ? <><LockKeyhole size={16} /> Level up to earn points</> : maxed ? <>{meta.name} is maxed</> : <><Sparkles size={17} /> Invest 1 point in {meta.name}</>}
    </button>
  </>;
}

export function TreeScreen({ c }: { c: Ctx }) {
  const { g } = c;
  const [branch, setBranch] = useState<"int" | "strength" | "social">("int");
  const nodes = TREE.filter(n => n.branch === branch);
  const [sel, setSel] = useState<string>("code");
  const selected = TREE_BY_ID[sel]?.branch === branch ? TREE_BY_ID[sel] : nodes[0];
  const st = nodeStatus(g, selected.id);
  const edges = nodes.filter(n => n.requires.length).map(n => [TREE_BY_ID[n.requires[0]], n] as const);
  const pos = (n: (typeof nodes)[number]) => ({ x: n.pos[0] * 33.3 + 16.5, y: n.pos[1] * 31 + 16 });
  return <>
    <TopBar title="Skill Tree" onBack={() => c.go("skills")} c={c} />
    <div className="tree-header"><div><span className="eyebrow">SPECIAL CURRENCY</span><h2>Choose your mastery.</h2></div><StatChip icon={<PixelIcon name="gem" scale={1.5} />} value={g.profile.gems} tone="purple" title="Gems" /></div>
    <div className="branch-tabs">{([["int", "Intelligence"], ["strength", "Strength"], ["social", "Social"]] as const).map(([k, l]) => <button key={k} className={branch === k ? "active" : ""} onClick={() => { setBranch(k); setSel(TREE.find(n => n.branch === k)!.id); }}>{l}</button>)}</div>
    <div className="skill-tree">
      <svg className="tree-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">{edges.map(([a, b]) => <line key={b.id} className={g.tree.includes(a.id) && g.tree.includes(b.id) ? "on" : ""} x1={pos(a).x} y1={pos(a).y} x2={pos(b).x} y2={pos(b).y} vectorEffect="non-scaling-stroke" />)}</svg>
      {nodes.map(n => { const s = nodeStatus(g, n.id).state, p = pos(n); return <button key={n.id} className={`tree-node ${s} ${selected.id === n.id ? "selected" : ""}`} style={{ left: `${p.x}%`, top: `${p.y}%` }} onClick={() => setSel(n.id)} aria-label={`${n.label} (${s})`}>{s === "locked" ? <LockKeyhole size={17} /> : <PixelIcon name={n.icon} scale={2} className={s === "available" ? "dim" : ""} />}</button>; })}
    </div>
    <div className="node-detail"><div className="node-detail-icon"><PixelIcon name={selected.icon} scale={2.5} /></div>
      <div><span className="eyebrow">{st.state === "unlocked" ? "UNLOCKED" : st.state === "available" ? "READY TO UNLOCK" : "LOCKED"} · LV.{selected.minLevel}+</span><h3>{selected.label}</h3><p>{selected.desc}</p>{st.reason && st.state !== "unlocked" && <p className="reason">{st.reason}</p>}</div>
      {st.state !== "unlocked" && <button className="primary-cta" disabled={!!st.reason} onClick={() => c.apply(unlockNode(g, selected.id))}>Unlock · {selected.cost} <PixelIcon name="gem" scale={1.5} /></button>}
    </div>
  </>;
}
