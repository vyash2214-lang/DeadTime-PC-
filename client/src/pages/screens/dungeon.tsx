import { useEffect, useRef, useState } from "react";
import { Heart, Lock, RotateCcw, Shield, Skull, Sparkles, Swords, Trophy, Zap } from "lucide-react";
import { PixelBoss, PixelHero, PixelIcon, PixelScene, heroOptionsFromGame } from "@/components/pixel";
import { POWER_CD, BURST_CD, battleAct, bagCount, bossDanger, bossUnlocked, nextBossMove, startBattle, type Battle, type BattleAction } from "@/lib/game";
import { BOSSES, BOSS_BY_ID, itemName, type Boss } from "@/lib/rpg";
import { GEAR_BY_ID, RARITY_COLOR } from "@/lib/rpg";
import { ProgressBar, TopBar, type Ctx } from "./shared";

const DANGER_LABEL = { easy: "Easy", fair: "Fair fight", hard: "Hard", deadly: "Deadly" } as const;
const MOVE_HINT: Record<string, string> = { hit: "Attack", heavy: "HEAVY HIT - guard!", poison: "Poison strike", heal: "Heal", shield: "Raising a ward", drain: "Life drain" };

export function DungeonScreen({ c }: { c: Ctx }) {
  const { g } = c;
  const [battle, setBattle] = useState<Battle | null>(null);
  const [error, setError] = useState("");
  const [shake, setShake] = useState<"" | "boss" | "hero">("");
  const lastFx = useRef<Battle | null>(null);
  const hero = heroOptionsFromGame(g);

  useEffect(() => { if (!shake) return; const t = window.setTimeout(() => setShake(""), 320); return () => window.clearTimeout(t); }, [shake]);

  const begin = (boss: Boss) => {
    const r = startBattle(g, boss.id);
    if (!r.ok) { setError(r.error); return; }
    setError(""); c.set(r.g); setBattle(r.battle);
  };
  const act = (a: BattleAction) => {
    if (!battle || battle.over) return;
    const before = g.profile.level;
    const r = battleAct(g, battle, a);
    if (r.error) { setError(r.error); return; }
    setError("");
    if (r.battle.fx.some(f => f.target === "boss" && f.kind !== "heal")) setShake("boss"); else if (r.battle.fx.some(f => f.target === "player" && f.kind === "dmg")) setShake("hero");
    lastFx.current = r.battle;
    c.set(r.g); setBattle(r.battle);
    if (r.battle.over === "win") c.notify(r.g.profile.level > before ? `Victory! You reached level ${r.g.profile.level}!` : "Victory!");
  };

  if (!battle) {
    const p = g.profile;
    return <>
      <TopBar title="Dungeon" onBack={() => c.go("home")} c={c} />
      <div className="dungeon-intro"><div><span className="eyebrow">BOSS RAIDS</span><h2>Spend a key. Slay a boss.</h2><p>Quests earn keys. Bosses drop gear, gold and gems. Losing costs a key but never your progress.</p></div><div className="key-count"><PixelIcon name="lock" scale={2} /><b>{p.keys}</b><small>/ 10 keys</small></div></div>
      {error && <p className="auth-error" role="alert">{error}</p>}
      <div className="boss-list">{BOSSES.map(b => {
        const open = bossUnlocked(g, b), rec = g.bosses[b.id], danger = open ? bossDanger(g, b) : null;
        return <article key={b.id} className={`boss-card ${open ? "" : "locked"}`}>
          <div className="boss-thumb"><PixelScene kind="dungeon" scale={4} className="boss-thumb-bg" seed={b.minLevel} /><PixelBoss kind={b.sprite} scale={open ? 3 : 3} className={open ? "" : "silhouette"} /></div>
          <div className="boss-info">
            <span className="eyebrow">{b.place.toUpperCase()}</span>
            <h3>{b.name}</h3><em>{b.title}</em>
            <p>{open ? b.flavor : `Reach level ${b.minLevel} to challenge.`}</p>
            <div className="boss-meta"><span>Lv.{b.minLevel}+</span><span><Heart size={11} /> {b.hp}</span>{rec?.wins ? <span className="won"><Trophy size={11} /> x{rec.wins}</span> : null}{danger && <span className={`danger ${danger}`}>{DANGER_LABEL[danger]}</span>}</div>
          </div>
          <button className="primary-cta boss-go" disabled={!open || p.keys < 1} onClick={() => begin(b)}>{open ? <><Swords size={15} /> Fight</> : <Lock size={15} />}</button>
        </article>;
      })}</div>
      <p className="helper-copy">Tip: Guard before Heavy Hits, bring potions, and equip your best gear. Arcane Burst ignores armour.</p>
    </>;
  }

  const boss = BOSS_BY_ID[battle.bossId], move = nextBossMove(battle), over = battle.over;
  const pot = bagCount(g, "potion_small"), grand = bagCount(g, "potion_large"), anti = bagCount(g, "antidote");
  return <>
    <TopBar title="Boss Fight" onBack={() => { if (!over && !window.confirm("Flee the fight? The key is already spent.")) return; setBattle(null); }} c={c} />
    <div className="arena">
      <PixelScene kind="dungeon" scale={3} className="arena-bg" seed={boss.minLevel} />
      <div className="arena-top"><span className="eyebrow">{boss.place.toUpperCase()}</span><h2>{boss.name}</h2>
        <div className="boss-health"><span style={{ width: `${(battle.bossHp / battle.bossMax) * 100}%` }} /></div>
        <div className="boss-health-copy"><span>{battle.bossHp} / {battle.bossMax} HP</span>{battle.bossShield && <span className="tag-ward">WARDED</span>}</div>
      </div>
      <div className="fighters">
        <div className={`fighter hero-side ${shake === "hero" ? "hit" : ""} ${over === "lose" ? "down" : ""}`}><PixelHero options={hero} scale={4} bob={!over} />{battle.fx.filter(f => f.target === "player").map((f, i) => <span key={`${battle.turn}-p${i}`} className={`float-fx ${f.kind}`} style={{ top: `${-6 - i * 14}px` }}>{f.text}</span>)}</div>
        <div className={`fighter boss-side ${shake === "boss" ? "hit" : ""} ${over === "win" ? "down" : ""}`}><PixelBoss kind={boss.sprite} scale={4} />{battle.fx.filter(f => f.target === "boss").map((f, i) => <span key={`${battle.turn}-b${i}`} className={`float-fx ${f.kind}`} style={{ top: `${-6 - i * 14}px` }}>{f.text}</span>)}</div>
      </div>
      {!over && <div className={`telegraph ${move.kind}`}><Skull size={12} /> Next: <b>{move.name}</b> - {MOVE_HINT[move.kind]}</div>}
    </div>

    <div className="combat-card">
      <div className="combat-player"><div className="portrait small"><PixelHero options={hero} scale={2} bob={false} /></div><div className="hp-block"><strong>Lv.{g.profile.level} {g.profile.name}{battle.poison > 0 && <em className="poisoned"> POISONED x{battle.poison}</em>}</strong><ProgressBar value={battle.hp} max={battle.maxHp} tone="red" label="Your HP" /><small><Heart size={11} /> {battle.hp} / {battle.maxHp}</small></div></div>

      {!over && <div className="combat-actions big">
        <button className="combat-primary" onClick={() => act("attack")}><PixelIcon name="sword" scale={1.5} /> Attack</button>
        <button onClick={() => act("guard")}><Shield size={16} /> Guard<small>half damage</small></button>
        <button disabled={battle.cdPower > 0} onClick={() => act("power")}><Zap size={16} /> Power<small>{battle.cdPower > 0 ? `${battle.cdPower}t` : "2.2x"}</small></button>
        <button disabled={battle.cdBurst > 0} onClick={() => act("burst")}><Sparkles size={16} /> Burst<small>{battle.cdBurst > 0 ? `${battle.cdBurst}t` : "pierces"}</small></button>
        <button disabled={pot < 1} onClick={() => act("potion_small")}><PixelIcon name="potion" scale={1.5} /> Potion<small>x{pot}</small></button>
        <button disabled={grand < 1} onClick={() => act("potion_large")}><PixelIcon name="potion" scale={1.5} /> Grand<small>x{grand}</small></button>
        <button disabled={anti < 1 || battle.poison < 1} onClick={() => act("antidote")}><PixelIcon name="flask" scale={1.5} /> Antidote<small>x{anti}</small></button>
      </div>}
      {error && <p className="auth-error" role="alert">{error}</p>}
      <ol className="battle-log" aria-live="polite">{battle.log.map((l, i) => <li key={i} className={i === battle.log.length - 1 ? "latest" : ""}>{l}</li>)}</ol>

      {over === "win" && battle.rewards && <div className="result-panel win"><div className="victory-banner"><Trophy size={18} /> {boss.name} defeated!</div>
        <div className="reward-row"><span><PixelIcon name="coin" scale={1.5} /> +{battle.rewards.gold}</span><span><PixelIcon name="star" scale={1.5} outline={false} /> +{battle.rewards.xp} XP</span><span><PixelIcon name="crystal" scale={1.5} /> +{battle.rewards.crystals}</span>{battle.rewards.gems > 0 && <span><PixelIcon name="gem" scale={1.5} /> +{battle.rewards.gems}</span>}</div>
        {battle.rewards.items.length > 0 && <div className="loot-drops">{battle.rewards.items.map((id, i) => { const it = GEAR_BY_ID[id]; return <span key={i} className="loot-chip" style={{ borderColor: it ? RARITY_COLOR[it.rarity] : undefined, color: it ? RARITY_COLOR[it.rarity] : undefined }}><PixelIcon name={it?.icon ?? "potion"} scale={1.5} /> {itemName(id)}</span>; })}</div>}
        {battle.rewards.firstClear && <p className="helper-copy">First clear bonus! Gems added.</p>}
        <div className="result-actions"><button className="outline-cta" onClick={() => setBattle(null)}>Back to bosses</button><button className="primary-cta" disabled={g.profile.keys < 1} onClick={() => begin(boss)}><RotateCcw size={14} /> Rematch ({g.profile.keys} keys)</button></div></div>}
      {over === "lose" && <div className="result-panel lose"><div className="defeat-banner"><Skull size={18} /> Defeated... for now.</div><p className="helper-copy">Quest progress is safe. Level up, buy potions, or upgrade gear, then try again.</p><div className="result-actions"><button className="outline-cta" onClick={() => setBattle(null)}>Back to bosses</button><button className="primary-cta" disabled={g.profile.keys < 1} onClick={() => begin(boss)}><RotateCcw size={14} /> Try again ({g.profile.keys} keys)</button></div></div>}
      <p className="cd-note">Power Strike {POWER_CD + 1}t cooldown · Arcane Burst {BURST_CD + 1}t cooldown</p>
    </div>
  </>;
}
