import { Pause, Play, RotateCcw, Zap } from "lucide-react";
import { PixelIcon } from "@/components/pixel";
import { TIMER_SECONDS, type TimerMode } from "@/lib/game";
import { TopBar, formatTime, type Ctx } from "./shared";

/** The countdown itself is driven by the Home shell (so it keeps running on other screens). */
export function PomodoroScreen({ c, onToggle, onReset, onMode }: { c: Ctx; onToggle: () => void; onReset: () => void; onMode: (m: TimerMode) => void }) {
  const t = c.g.timer, total = TIMER_SECONDS[t.mode];
  const done = t.remaining === 0;
  return <>
    <TopBar title="Pomodoro" onBack={() => c.go("home")} c={c} />
    <div className="timer-copy"><span className="eyebrow">FOCUS SANCTUARY</span><h2>Stay focused.<br />Level your life.</h2><p>{c.g.profile.focusSessions} completed focus sessions</p></div>
    <div className={`timer-orb ${t.running ? "running" : ""}`} style={{ ["--timer-progress" as string]: `${(t.remaining / total) * 100}%` }} role="timer" aria-label={`${formatTime(t.remaining)} remaining`}>
      <div className="timer-orb-inner"><PixelIcon name="tomato" scale={6} className="tomato-big" /><strong>{formatTime(t.remaining)}</strong><span>{t.running ? "In focus" : done ? "Complete" : t.remaining < total ? "Paused" : "Ready when you are"}</span></div>
    </div>
    <div className="timer-controls"><button className="timer-play" onClick={onToggle} aria-label={t.running ? "Pause" : "Start"}>{t.running ? <Pause size={22} fill="currentColor" /> : <Play size={22} fill="currentColor" />}</button><button className="timer-reset" onClick={onReset}><RotateCcw size={16} /> Reset</button></div>
    <div className="timer-modes">{(["Focus", "Short Break", "Long Break"] as TimerMode[]).map(m => <button key={m} className={t.mode === m ? "active" : ""} onClick={() => onMode(m)}>{m}<small>{TIMER_SECONDS[m] / 60} min</small></button>)}</div>
    <div className="timer-footer"><Zap size={14} /> Finish a focus session for <b>+25 XP and 8 gold</b></div>
  </>;
}
