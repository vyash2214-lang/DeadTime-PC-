import { useState } from "react";
import { ArrowRight, Check, ChevronRight, Flame, Plus, RotateCcw } from "lucide-react";
import { PixelIcon } from "@/components/pixel";
import { cancelQuest, completeQuest, deleteQuest, saveQuest, questXp, type Category, type Difficulty, type Quest } from "@/lib/game";
import type { IconName } from "@/lib/icons";
import { Modal, formatShortDate, TopBar, type Ctx } from "./shared";

export const categoryIcon: Record<Category, IconName> = { Intelligence: "book", Strength: "dumbbell", Social: "people", Other: "flask" };
const catLabel = (c: Category) => (c === "Intelligence" ? "IQ" : c);

export function QuestCard({ quest, c }: { quest: Quest; c: Ctx }) {
  const open = !quest.completed && !quest.cancelled;
  const xp = open ? c.d.xpFor(quest) : quest.xp;
  return (
    <article className={`quest-card ${open ? "" : "completed"}`}>
      <div className={`quest-icon ${quest.category.toLowerCase()}`}><PixelIcon name={categoryIcon[quest.category]} scale={2} /></div>
      <div className="quest-main">
        <h3>{quest.name}{quest.repeat && <RotateCcw size={11} className="repeat-mark" aria-label="Repeats daily" />}</h3>
        <p>{catLabel(quest.category)} <span>•</span> {quest.completed ? <span className="done-badge"><Check size={11} /> Done</span> : quest.cancelled ? <span className="done-badge">Canceled</span> : <span className={`difficulty ${quest.difficulty.toLowerCase()}`}>{quest.difficulty}</span>} <span>•</span> {quest.minutes} min{quest.completedAt && <> <span>•</span> {formatShortDate(quest.completedAt)}</>}</p>
      </div>
      <div className="quest-reward">
        <span><PixelIcon name="star" scale={1} outline={false} /> +{xp} XP</span>
        {open && <button className="quest-check" onClick={() => c.apply(completeQuest(c.g, quest.id, c.today))} aria-label={`Complete ${quest.name}`}><Check size={16} /></button>}
      </div>
      {open && <div className="quest-actions"><button onClick={() => c.openQuest(quest.id)}>Edit</button><button onClick={() => { c.set(cancelQuest(c.g, quest.id)); c.notify("Quest canceled. No reward."); }}>Cancel</button><button onClick={() => { c.set(deleteQuest(c.g, quest.id)); c.notify("Quest removed."); }}>Delete</button></div>}
      {!open && quest.completed && quest.repeat && <div className="quest-actions"><span className="muted">Resets tomorrow</span></div>}
      {!open && <div className="quest-actions"><button onClick={() => { c.set(deleteQuest(c.g, quest.id)); }}>Remove</button></div>}
    </article>
  );
}

export function QuestsScreen({ c }: { c: Ctx }) {
  const [tab, setTab] = useState<"active" | "done">("active");
  const active = c.g.quests.filter(q => !q.completed && !q.cancelled);
  const done = c.g.quests.filter(q => q.completed || q.cancelled);
  const list = tab === "active" ? active : done;
  return <>
    <TopBar title="Quest Journal" c={c} />
    <div className="page-intro"><div><span className="eyebrow">DAILY ADVENTURE LOG</span><h2>Make today count.</h2><p>{active.length} quest{active.length === 1 ? "" : "s"} waiting · {c.g.daily.completed} done today</p></div><button className="round-add" onClick={() => c.openQuest()} aria-label="Add quest"><Plus size={21} /></button></div>
    <div className="streak-banner"><div className="streak-flame"><Flame size={21} fill="currentColor" /></div><div><strong>{c.g.profile.streak} day streak</strong><span>Best: {c.g.profile.bestStreak} days · +{Math.round(c.d.streakBonus * 100)}% XP bonus</span></div><ChevronRight size={17} /></div>
    <div className="tabs two"><button className={tab === "active" ? "active" : ""} onClick={() => setTab("active")}>Active ({active.length})</button><button className={tab === "done" ? "active" : ""} onClick={() => setTab("done")}>Finished ({done.length})</button></div>
    <div className="quest-list full-quest-list">{list.map(q => <QuestCard key={q.id} quest={q} c={c} />)}{list.length === 0 && <div className="empty-note">{tab === "active" ? "No active quests. Forge a new one and earn XP!" : "Finished quests will appear here."}</div>}</div>
    <button className="outline-cta" onClick={() => c.openQuest()}><Plus size={16} /> Create another quest</button>
  </>;
}

export function QuestModal({ c, editId, onClose }: { c: Ctx; editId?: string; onClose: () => void }) {
  const initial = c.g.quests.find(q => q.id === editId);
  const [name, setName] = useState(initial?.name ?? "");
  const [category, setCategory] = useState<Category>(initial?.category ?? "Intelligence");
  const [difficulty, setDifficulty] = useState<Difficulty>(initial?.difficulty ?? "Easy");
  const [minutes, setMinutes] = useState(initial?.minutes ?? 15);
  const [repeat, setRepeat] = useState(initial?.repeat === "daily");
  const [error, setError] = useState("");
  const xp = questXp(difficulty, minutes);
  const preview = c.d.xpFor({ category, name, xp });
  const submit = () => {
    if (!name.trim()) return setError("Give your quest a name first.");
    c.set(saveQuest(c.g, { name, category, difficulty, minutes, xp, repeat: repeat ? "daily" : undefined, cancelled: false }, editId, c.today));
    c.notify(editId ? "Quest updated." : "New quest added to your journal.");
    c.go("quests"); onClose();
  };
  return <Modal title={initial ? "Edit quest" : "What's your quest?"} eyebrow="QUEST FORGE" onClose={onClose}>
    <input className="quest-input" value={name} onChange={e => { setName(e.target.value); setError(""); }} placeholder="e.g. Learn Python basics..." autoFocus maxLength={80} onKeyDown={e => e.key === "Enter" && submit()} aria-label="Quest name" />
    {error && <div className="auth-error" role="alert">{error}</div>}
    <label>Category</label>
    <div className="choice-grid four">{(["Intelligence", "Strength", "Social", "Other"] as Category[]).map(i => <button key={i} className={category === i ? "selected" : ""} onClick={() => setCategory(i)}><PixelIcon name={categoryIcon[i]} scale={2} /><span>{catLabel(i)}</span></button>)}</div>
    <label>Difficulty</label>
    <div className="choice-grid three difficulty-grid">{(["Easy", "Medium", "Hard"] as Difficulty[]).map(i => <button key={i} className={`${difficulty === i ? "selected" : ""} ${i.toLowerCase()}`} onClick={() => setDifficulty(i)}><span className="difficulty-dot" />{i}</button>)}</div>
    <label>Time estimate</label>
    <div className="time-grid">{[5, 15, 30, 45, 60].map(v => <button key={v} className={minutes === v ? "selected" : ""} onClick={() => setMinutes(v)}>{v} min</button>)}</div>
    <label className="repeat-toggle"><input type="checkbox" checked={repeat} onChange={e => setRepeat(e.target.checked)} /><span className="auth-check" /> Repeat daily (resets every morning)</label>
    <div className="xp-preview"><PixelIcon name="star" scale={2.5} outline={false} /><div><span>Calculated reward</span><strong>+{preview} XP</strong></div><small>{difficulty} · {minutes} min{preview !== xp ? ` · base ${xp}` : ""}</small></div>
    <button className="primary-cta wide-cta" onClick={submit}>{initial ? "Save Quest" : "Create Quest"} <ArrowRight size={15} /></button>
  </Modal>;
}
