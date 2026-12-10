import { useState } from "react";
import { Eye, EyeOff, KeyRound, Loader2, Mail, Gamepad2, ShieldCheck } from "lucide-react";
import { PixelScene, PixelTitle } from "@/components/pixel";
import { api, passwordProblem, passwordStrength, type ApiUser } from "@/lib/api";

export type SessionUser = { id: string; email: string; name: string; guest?: boolean };
export const toSession = (u: ApiUser): SessionUser => ({ id: u.id, email: u.email, name: u.displayName });
export const GUEST: SessionUser = { id: "guest", email: "", name: "Guest", guest: true };

const STRENGTH = ["", "Weak", "Good", "Strong"];

export default function Login({ onAuthed, notice }: { onAuthed: (user: SessionUser) => void; notice?: string }) {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const strength = passwordStrength(password);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError("");
    if (!/^\S+@\S+\.\S{2,}$/.test(email.trim())) return setError("Enter a valid email address.");
    if (mode === "signup") {
      const problem = passwordProblem(password);
      if (problem) return setError(`Password: ${problem}`);
      if (password !== confirm) return setError("Passwords don't match.");
    } else if (!password) return setError("Enter your password.");
    setBusy(true);
    const res = mode === "login" ? await api.login(email, password, remember) : await api.register(email, password, remember);
    setBusy(false);
    if (res.ok) onAuthed(toSession(res.data.user)); else setError(res.error);
  };

  return (
    <div className="app-frame">
      <div className="app-shell auth-shell">
        <PixelScene kind="hero" hero={{}} scale={3} className="auth-scene" />
        <div className="auth-fade" />
        <div className="auth-content">
          <div className="auth-brand">
            <PixelTitle scale={7} className="auth-title" />
            <p>Turn your free time into an adventure.</p>
          </div>

          <form className="auth-card" onSubmit={submit} noValidate>
            <div className="auth-tabs" role="tablist">
              <button type="button" role="tab" aria-selected={mode === "login"} className={mode === "login" ? "active" : ""} onClick={() => { setMode("login"); setError(""); }}>Log In</button>
              <button type="button" role="tab" aria-selected={mode === "signup"} className={mode === "signup" ? "active" : ""} onClick={() => { setMode("signup"); setError(""); }}>Sign Up</button>
            </div>

            <label className="auth-field"><Mail size={16} /><input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Email address" autoComplete="email" aria-label="Email address" maxLength={254} /></label>
            <label className="auth-field"><KeyRound size={16} /><input type={show ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)} placeholder={mode === "signup" ? "Create a password" : "Password"} autoComplete={mode === "login" ? "current-password" : "new-password"} aria-label="Password" maxLength={128} /><button type="button" className="auth-eye" onClick={() => setShow(s => !s)} aria-label={show ? "Hide password" : "Show password"}>{show ? <EyeOff size={16} /> : <Eye size={16} />}</button></label>
            {mode === "signup" && <>
              <label className="auth-field"><KeyRound size={16} /><input type={show ? "text" : "password"} value={confirm} onChange={e => setConfirm(e.target.value)} placeholder="Confirm password" autoComplete="new-password" aria-label="Confirm password" maxLength={128} /></label>
              <div className="pw-meter" aria-live="polite"><div className="pw-bars">{[1, 2, 3].map(i => <i key={i} className={strength >= i ? `on s${strength}` : ""} />)}</div><span>{password ? `${STRENGTH[strength] || "Too short"} · 8+ characters with letters and numbers` : "8+ characters with letters and numbers"}</span></div>
            </>}

            <label className="auth-remember"><input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} /><span className="auth-check" /> Keep me logged in for 30 days</label>

            {(error || notice) && <div className={`auth-error ${error ? "" : "info"}`} role="alert">{error || notice}</div>}

            <button className="primary-cta auth-submit" type="submit" disabled={busy}>{busy ? <><Loader2 size={17} className="spin" /> Checking…</> : mode === "login" ? "Enter the Vale" : "Create Account"}</button>

            <div className="auth-divider"><span>or</span></div>
            <button type="button" className="outline-cta" onClick={() => onAuthed(GUEST)}><Gamepad2 size={16} /> Play as guest</button>
          </form>
          <p className="auth-foot"><ShieldCheck size={12} /> Passwords are salted &amp; hashed. Guest progress stays on this device.</p>
        </div>
      </div>
    </div>
  );
}
