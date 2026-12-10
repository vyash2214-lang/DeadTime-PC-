import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Cloud, CloudOff, KeyRound, LogOut, RotateCcw, Trophy } from "lucide-react";
import { PixelIcon } from "@/components/pixel";
import { api, passwordProblem } from "@/lib/api";
import { clearLocal, writeLocal } from "@/lib/save";
import { TIMER_SECONDS, completeFocus, createCharacter, derive, newGame, rollover, todayKey, type Game, type Result, type TimerMode } from "@/lib/game";
import CharacterCreate from "./CharacterCreate";
import type { SessionUser } from "./Login";
import { AvatarScreen } from "./screens/avatar";
import { DungeonScreen } from "./screens/dungeon";
import { HomeScreen } from "./screens/home";
import { InventoryScreen } from "./screens/inventory";
import { PomodoroScreen } from "./screens/pomodoro";
import { QuestModal, QuestsScreen } from "./screens/quests";
import { Modal, BottomNav, type Ctx, type Screen } from "./screens/shared";
import { SkillsScreen, TreeScreen } from "./screens/skills";
import { WorldScreen } from "./screens/world";

type Toast = { id: number; text: string };
type Sync = "local" | "saved" | "saving" | "offline";

export default function Home({ user, initial, offline, onLogout }: { user: SessionUser; initial: Game; offline: boolean; onLogout: (message?: string) => void }) {
  const [g, setG] = useState<Game>(() => rollover(initial));
  const [screen, setScreen] = useState<Screen>("home");
  const [questModal, setQuestModal] = useState<{ id?: string } | null>(null);
  const [settings, setSettings] = useState(false);
  const [levelUp, setLevelUp] = useState<{ level: number; points: number } | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [sync, setSync] = useState<Sync>(user.guest ? "local" : offline ? "offline" : "saved");
  const [today, setToday] = useState(todayKey());
  const gRef = useRef(g); gRef.current = g;
  const toastId = useRef(0);
  const dirty = useRef(false);
  const saveTimer = useRef<number | null>(null);
  const mainRef = useRef<HTMLElement>(null);

  /* ---------------- toasts ---------------- */
  const notify = useCallback((text: string) => {
    const id = ++toastId.current;
    setToasts(t => [...t.slice(-2), { id, text }]);
    window.setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3200);
  }, []);

  const apply = useCallback((r: Result) => {
    setG(r.g);
    r.msgs.slice(0, 3).forEach(notify);
    if (r.levels.length) setLevelUp({ level: r.levels[r.levels.length - 1], points: r.levels.length });
  }, [notify]);

  /* ---------------- persistence ---------------- */
  const flush = useCallback(async (keepalive = false) => {
    if (saveTimer.current) { window.clearTimeout(saveTimer.current); saveTimer.current = null; }
    if (user.guest || !dirty.current) return;
    dirty.current = false;
    setSync("saving");
    const res = await api.putSave(gRef.current, keepalive);
    if (res.ok) setSync(s => (dirty.current ? s : "saved"));
    else if (res.status === 401) onLogout("Your session expired. Please log in again.");
    else { dirty.current = true; setSync("offline"); }
  }, [user.guest, onLogout]);

  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; if (g.created) writeLocal(user, g); return; }
    writeLocal(user, g);
    if (user.guest) return;
    dirty.current = true;
    if (!saveTimer.current) saveTimer.current = window.setTimeout(() => { saveTimer.current = null; void flush(); }, 1800);
  }, [g, user, flush]);

  useEffect(() => {
    const onHide = () => { if (document.visibilityState === "hidden") void flush(true); };
    const onOnline = () => { if (dirty.current) void flush(); };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onHide);
    window.addEventListener("online", onOnline);
    return () => { document.removeEventListener("visibilitychange", onHide); window.removeEventListener("pagehide", onHide); window.removeEventListener("online", onOnline); };
  }, [flush]);
  // Offline on arrival: push the local copy as soon as the server is reachable again.
  useEffect(() => {
    if (!offline || user.guest) return;
    dirty.current = true;
    const id = window.setInterval(() => { if (dirty.current) void flush(); else window.clearInterval(id); }, 15000);
    return () => window.clearInterval(id);
  }, [offline, user.guest, flush]);

  /* ---------------- day rollover ---------------- */
  useEffect(() => {
    const check = () => { setToday(todayKey()); setG(prev => rollover(prev)); };
    check();
    const id = window.setInterval(check, 60_000);
    document.addEventListener("visibilitychange", check);
    return () => { window.clearInterval(id); document.removeEventListener("visibilitychange", check); };
  }, []);

  /* ---------------- pomodoro ---------------- */
  const running = g.timer.running;
  useEffect(() => {
    if (!running) return;
    const tick = () => {
      const cur = gRef.current, end = cur.timer.endAt;
      if (!cur.timer.running || end == null) return;
      const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      if (left <= 0) { apply(completeFocus(cur)); return; }
      if (left !== cur.timer.remaining) setG(p => ({ ...p, timer: { ...p.timer, remaining: left } }));
    };
    tick();
    const id = window.setInterval(tick, 500);
    return () => window.clearInterval(id);
  }, [running, apply]);
  const toggleTimer = () => {
    const t = g.timer;
    if (t.running) { const left = Math.max(1, Math.ceil(((t.endAt ?? Date.now()) - Date.now()) / 1000)); setG({ ...g, timer: { ...t, running: false, endAt: null, remaining: left } }); return; }
    const remaining = t.remaining > 0 ? t.remaining : TIMER_SECONDS[t.mode];
    setG({ ...g, timer: { ...t, remaining, running: true, endAt: Date.now() + remaining * 1000 } });
  };
  const resetTimer = () => setG({ ...g, timer: { ...g.timer, remaining: TIMER_SECONDS[g.timer.mode], running: false, endAt: null } });
  const setMode = (mode: TimerMode) => setG({ ...g, timer: { mode, remaining: TIMER_SECONDS[mode], running: false, endAt: null } });

  /* ---------------- navigation ---------------- */
  const go = useCallback((s: Screen) => { setScreen(s); mainRef.current?.scrollTo({ top: 0 }); }, []);
  const d = useMemo(() => derive(g), [g]);
  const c: Ctx = { g, d, today, apply, set: setG, notify, go, openQuest: id => setQuestModal({ id }), openSettings: () => setSettings(true) };

  /* ---------------- character creation gate ---------------- */
  if (!g.created) {
    return <CharacterCreate onDone={(name, cape) => {
      const r = createCharacter(g, name, cape);
      if (r.ok) setG(r.g);
    }} />;
  }

  return <div className="app-frame"><div className="app-shell">
    {sync === "offline" && !user.guest && <div className="offline-bar" role="status"><CloudOff size={13} /> Offline - progress is saved on this device and will sync later.</div>}
    <main className="app-main" ref={mainRef} id="main">
      {screen === "home" && <HomeScreen c={c} />}
      {screen === "quests" && <QuestsScreen c={c} />}
      {screen === "skills" && <SkillsScreen c={c} />}
      {screen === "tree" && <TreeScreen c={c} />}
      {screen === "inventory" && <InventoryScreen c={c} />}
      {screen === "avatar" && <AvatarScreen c={c} />}
      {screen === "dungeon" && <DungeonScreen c={c} />}
      {screen === "pomodoro" && <PomodoroScreen c={c} onToggle={toggleTimer} onReset={resetTimer} onMode={setMode} />}
      {screen === "world" && <WorldScreen c={c} />}
    </main>
    <BottomNav screen={screen} onNavigate={go} />

    {questModal && <QuestModal c={c} editId={questModal.id} onClose={() => setQuestModal(null)} />}
    {settings && <SettingsModal user={user} g={g} sync={sync} onClose={() => setSettings(false)} onLogout={async () => { await flush(); onLogout(); }} onLogoutAll={async () => { await flush(); await api.logoutAll(); onLogout("Signed out of all devices."); }}
      onReset={() => { setSettings(false); setScreen("home"); setG(newGame()); }} notify={notify} />}
    {levelUp && <Modal title={`Level ${levelUp.level}!`} eyebrow="LEVEL UP" onClose={() => setLevelUp(null)} className="levelup-modal">
      <div className="levelup-body"><PixelIcon name="star" scale={6} /><p>You grew stronger. Max HP and attack went up{levelUp.points > 1 ? `, and you earned ${levelUp.points} skill points` : ", and you earned a skill point"}.</p>
        <div className="result-actions"><button className="outline-cta" onClick={() => setLevelUp(null)}>Keep going</button><button className="primary-cta" onClick={() => { setLevelUp(null); go("tree"); }}><Trophy size={14} /> Spend points</button></div></div>
    </Modal>}
    <div className="toasts" aria-live="polite">{toasts.map(t => <div key={t.id} className="toast">{t.text}</div>)}</div>
  </div></div>;
}

function SettingsModal({ user, g, sync, onClose, onLogout, onLogoutAll, onReset, notify }: { user: SessionUser; g: Game; sync: Sync; onClose: () => void; onLogout: () => void; onLogoutAll: () => void; onReset: () => void; notify: (s: string) => void }) {
  const [pw, setPw] = useState({ current: "", next: "" });
  const [pwMsg, setPwMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const changePw = async () => {
    const problem = passwordProblem(pw.next);
    if (problem) { setPwMsg({ ok: false, text: problem }); return; }
    setBusy(true);
    const res = await api.changePassword(pw.current, pw.next);
    setBusy(false);
    if (res.ok) { setPw({ current: "", next: "" }); setPwMsg({ ok: true, text: "Password changed. Other devices were signed out." }); notify("Password changed."); }
    else setPwMsg({ ok: false, text: res.error });
  };
  const syncText = { local: "This device only", saved: "Synced to your account", saving: "Saving...", offline: "Offline - will sync" }[sync];
  return <Modal title="Settings" eyebrow="ACCOUNT" onClose={onClose}>
    <div className="settings-list">
      <div className="settings-row"><span>Hero</span><b>{g.profile.name}</b></div>
      <div className="settings-row"><span>Account</span><b>{user.guest ? "Guest" : user.email}</b></div>
      <div className="settings-row"><span>Save</span><b className="sync-state">{sync === "offline" ? <CloudOff size={13} /> : <Cloud size={13} />} {syncText}</b></div>
      {user.guest && <p className="helper-copy">Guest progress lives only in this browser. Create an account to keep it safe and play anywhere.</p>}
    </div>
    {!user.guest && <div className="settings-block"><h3 className="list-sub"><KeyRound size={13} /> Change password</h3>
      <input type="password" autoComplete="current-password" placeholder="Current password" value={pw.current} onChange={e => setPw({ ...pw, current: e.target.value })} />
      <input type="password" autoComplete="new-password" placeholder="New password (8+ chars, letters and numbers)" value={pw.next} onChange={e => setPw({ ...pw, next: e.target.value })} />
      {pwMsg && <p className={`auth-error ${pwMsg.ok ? "info" : ""}`} role="alert">{pwMsg.text}</p>}
      <button className="outline-cta" disabled={busy || !pw.current || !pw.next} onClick={changePw}>{busy ? "Updating..." : "Update password"}</button></div>}
    <div className="settings-block">
      {!confirmReset ? <button className="outline-cta danger" onClick={() => setConfirmReset(true)}><RotateCcw size={14} /> Reset progress</button>
        : <div className="confirm-row"><span>Erase this hero and start over?</span><button className="outline-cta" onClick={() => setConfirmReset(false)}>Keep</button><button className="primary-cta danger" onClick={() => { if (user.guest) clearLocal(user); onReset(); }}>Erase</button></div>}
      {!user.guest && <button className="outline-cta" onClick={onLogoutAll}>Sign out of all devices</button>}
      <button className="primary-cta wide-cta" onClick={onLogout}><LogOut size={15} /> Log out</button>
    </div>
  </Modal>;
}
