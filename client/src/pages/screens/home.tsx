import { ArrowRight, ChevronRight, Flame, Pause, Play, Plus, Settings } from "lucide-react";
import { PixelHero, PixelIcon, PixelScene, heroOptionsFromGame } from "@/components/pixel";
import { canClaimDaily, claimDaily, nextDailyDay, xpForLevel } from "@/lib/game";
import { DAILY_REWARDS } from "@/lib/rpg";
import { QuestCard } from "./quests";
import { ProgressBar, SectionHeader, StatChip, formatTime, type Ctx } from "./shared";

export function HomeScreen({ c }: { c: Ctx }) {
  const { g } = c, p = g.profile, need = xpForLevel(p.level);
  const hero = heroOptionsFromGame(g);
  const active = g.quests.filter(q => !q.completed && !q.cancelled);
  const total = active.length + g.daily.completed;
  const canClaim = canClaimDaily(g, c.today), day = nextDailyDay(g, c.today);
  const hour = new Date().getHours();
  const greeting = hour < 5 ? "NIGHT OWL" : hour < 12 ? "GOOD MORNING" : hour < 18 ? "GOOD AFTERNOON" : "GOOD EVENING";
  return <>
    <div className="home-title"><div><span className="eyebrow">{greeting}, {p.name.toUpperCase()}</span><h1>Ready for your next quest?</h1></div><button className="profile-dot" onClick={() => c.go("avatar")} aria-label="Open avatar"><PixelIcon name="helmet" scale={1.5} /></button></div>

    <div className="profile-strip">
      <button className="portrait" onClick={() => c.go("avatar")} aria-label="Open avatar"><PixelHero options={hero} scale={3} bob={false} /></button>
      <div className="profile-copy">
        <div className="level-row"><span>Lv.{p.level}</span><span className="rank-label">{p.title}</span></div>
        <ProgressBar value={p.xp} max={need} tone="gold" label="Experience" />
        <small>{p.xp} / {need} XP</small>
      </div>
      <div className="profile-actions"><StatChip icon={<PixelIcon name="coin" scale={1} />} value={p.gold} title="Gold" /><button className="icon-button" onClick={c.openSettings} aria-label="Settings"><Settings size={17} /></button></div>
    </div>

    {canClaim && <button className="daily-card" onClick={() => { const r = claimDaily(g, c.today); c.apply(r); }}>
      <PixelIcon name="chest" scale={3} /><div><span className="eyebrow">DAILY REWARD · DAY {day}</span><strong>{DAILY_REWARDS[day - 1].label} + 1 key</strong></div><span className="claim-pill">Claim</span>
    </button>}

    <button className="world-banner" onClick={() => c.go("world")}><PixelScene kind="hero" hero={hero} scale={3} className="banner-scene" /><div className="world-banner-copy"><span className="eyebrow">YOUR WORLD · HOUSE TIER {p.houseTier}</span><strong>The Moonlit Vale</strong><span>Tap to build your realm <ArrowRight size={13} /></span></div><span className="banner-arrow"><ChevronRight size={18} /></span></button>

    <section className="dashboard-section"><SectionHeader title="Today's Progress" action="View journal" onAction={() => c.go("quests")} />
      <div className="progress-card">
        <div className="progress-summary"><div><strong>{g.daily.completed} <small>/ {Math.max(total, 1)}</small></strong><span>quests completed</span></div><div className="today-xp"><span>+{g.daily.xp} XP</span><small>today</small></div></div>
        <ProgressBar value={g.daily.completed} max={Math.max(total, 1)} label="Daily progress" />
        <div className="progress-footer"><span><Flame size={14} /> {p.streak} day streak</span><button onClick={() => c.openQuest()}><Plus size={14} /> Add quest</button></div>
      </div>
    </section>

    <button className="pomodoro-mini" onClick={() => c.go("pomodoro")}><PixelIcon name="tomato" scale={3} /><div><span>Pomodoro</span><strong>{formatTime(g.timer.remaining)}</strong></div><span className="play-mini">{g.timer.running ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}</span></button>

    <section className="dashboard-section"><SectionHeader title="Active Quests" action="See all" onAction={() => c.go("quests")} />
      <div className="quest-list home-quests">{active.slice(0, 3).map(q => <QuestCard key={q.id} quest={q} c={c} />)}{active.length === 0 && <div className="empty-note">All clear! Add a quest to keep the XP flowing.</div>}</div>
    </section>

    <div className="quick-adventure-grid">
      <button onClick={() => c.go("dungeon")}><PixelIcon name="sword" scale={2} /><span>Dungeon</span><small>{p.keys} key{p.keys === 1 ? "" : "s"}</small></button>
      <button onClick={() => c.go("tree")}><PixelIcon name="brain" scale={2} /><span>Skill Tree</span><small>{p.skillPoints} points</small></button>
      <button onClick={() => c.go("inventory")}><PixelIcon name="chest" scale={2} /><span>Shop</span><small>{p.gold} gold</small></button>
    </div>
  </>;
}
