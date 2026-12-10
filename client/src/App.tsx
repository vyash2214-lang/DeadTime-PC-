import { useCallback, useEffect, useState } from "react";
import ErrorBoundary from "./components/ErrorBoundary";
import Home from "./pages/Home";
import Login, { toSession, type SessionUser } from "./pages/Login";
import Splash from "./pages/Splash";
import { api } from "./lib/api";
import { loadGame } from "./lib/save";
import type { Game } from "./lib/game";

type Phase = "boot" | "login" | "splash" | "game";
type Loaded = { game: Game; source: "cloud" | "local" | "new"; offline: boolean };

export default function App() {
  const [phase, setPhase] = useState<Phase>("boot");
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [notice, setNotice] = useState<string | undefined>();

  // Restore a "keep me logged in" session; otherwise land on the login page.
  useEffect(() => {
    let alive = true;
    api.me().then(res => {
      if (!alive) return;
      if (res.ok && res.data.user) { setUser(toSession(res.data.user)); setPhase("splash"); }
      else setPhase("login");
    });
    return () => { alive = false; };
  }, []);

  // Load the save while the splash plays.
  useEffect(() => {
    if (phase !== "splash" || !user) return;
    let alive = true;
    setLoaded(null);
    loadGame(user).then(l => { if (alive) setLoaded(l); });
    return () => { alive = false; };
  }, [phase, user]);

  const onAuthed = useCallback((u: SessionUser) => { setNotice(undefined); setUser(u); setPhase("splash"); }, []);
  const onSplashDone = useCallback(() => setPhase("game"), []);
  const logout = useCallback(async (message?: string) => {
    if (user && !user.guest) await api.logout();
    setUser(null); setLoaded(null); setNotice(message); setPhase("login");
  }, [user]);

  return (
    <ErrorBoundary>
      <>
        {phase === "boot" && <div className="app-frame"><div className="app-shell boot-shell" role="status" aria-label="Loading"><span className="boot-dot" /></div></div>}
        {phase === "login" && <Login onAuthed={onAuthed} notice={notice} />}
        {phase === "splash" && user && <Splash name={user.guest ? "traveller" : user.email.split("@")[0]} ready={!!loaded} onDone={onSplashDone} />}
        {phase === "game" && user && loaded && <Home key={user.id} user={user} initial={loaded.game} offline={loaded.offline} onLogout={logout} />}
      </>
    </ErrorBoundary>
  );
}
