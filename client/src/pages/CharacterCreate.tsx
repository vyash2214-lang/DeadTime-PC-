import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { PixelHero, PixelIcon, PixelScene } from "@/components/pixel";
import { CAPE_COLORS, validateName } from "@/lib/game";

const LINES = [
  "Ah, a traveller at last! I am Pip, keeper of the Moonlit Vale.",
  "Out here, every task you finish becomes XP, gold and glory. Slay your to-do list, and you'll slay monsters too.",
  "Before we begin... what shall the world call you, hero?",
];

/** First-run dialogue (after the splash): Pip greets you, you name your hero and pick a cape. */
export default function CharacterCreate({ onDone }: { onDone: (name: string, cape: string) => void }) {
  const [step, setStep] = useState(0); // 0..2 = lines, 3 = name form, 4 = farewell
  const [shown, setShown] = useState(0);
  const [name, setName] = useState("");
  const [cape, setCape] = useState(CAPE_COLORS[0]);
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);

  const text = step < 3 ? LINES[step] : step === 3 ? "Choose your name and the colour of your cape." : `Welcome, ${name.trim()}! Your first quests are waiting. Let's go!`;

  useEffect(() => {
    setShown(0);
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) { setShown(text.length); return; }
    const id = window.setInterval(() => setShown(n => { if (n >= text.length) { window.clearInterval(id); return n; } return n + 1; }), 22);
    return () => window.clearInterval(id);
  }, [text]);

  useEffect(() => { if (step === 3) input.current?.focus(); }, [step]);
  useEffect(() => { if (step !== 4) return; const t = window.setTimeout(() => onDone(name.trim(), cape), 1800); return () => window.clearTimeout(t); }, [step]);

  const typing = shown < text.length;
  const advance = () => { if (typing) return setShown(text.length); if (step < 3) setStep(step + 1); };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const v = validateName(name);
    if (!v.ok) return setError(v.error);
    setName(v.name); setError(""); setStep(4);
  };

  return (
    <div className="app-frame">
      <div className="app-shell create-shell">
        <PixelScene kind="night" scale={3} className="create-scene" />
        <div className="create-vignette" />
        <div className="create-stage">
          {step >= 3 && <div className="create-hero"><PixelHero options={{ capeColor: cape }} scale={step === 4 ? 6 : 5} /></div>}
        </div>
        <div className="create-dialog" onClick={step < 3 ? advance : undefined}>
          <div className="dialog-speaker"><PixelIcon name="wisp" scale={4} className="pip" /><b>Pip</b></div>
          <p className="dialog-text" aria-live="polite">{text.slice(0, shown)}{typing && <span className="caret">▌</span>}</p>
          {step < 3 && <button className="dialog-next" onClick={e => { e.stopPropagation(); advance(); }} aria-label="Continue">{typing ? "Skip" : "Next"} <ArrowRight size={14} /></button>}
          {step === 3 && !typing && (
            <form className="create-form" onSubmit={submit}>
              <label className="auth-field"><input ref={input} value={name} onChange={e => { setName(e.target.value); setError(""); }} placeholder="Hero name (e.g. Ari)" maxLength={14} aria-label="Hero name" autoComplete="off" /></label>
              <div className="cape-row" role="radiogroup" aria-label="Cape colour">{CAPE_COLORS.map(c => <button type="button" key={c} role="radio" aria-checked={cape === c} className={cape === c ? "selected" : ""} style={{ background: c }} onClick={() => setCape(c)} aria-label={`Cape ${c}`} />)}</div>
              {error && <div className="auth-error" role="alert">{error}</div>}
              <button className="primary-cta" type="submit">Begin Adventure <ArrowRight size={16} /></button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
