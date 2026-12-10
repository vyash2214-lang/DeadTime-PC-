import { useEffect, useRef, useState } from "react";
import { PixelScene, PixelTitle } from "@/components/pixel";

const TIPS = ["Sharpening swords…", "Lighting the torches…", "Gathering your quests…", "Waking the Moonlit Vale…", "Ready!"];

/** Post-login splash: DeadTime title + a segmented loading bar. Waits at 92% until `ready` (save data loaded). */
export default function Splash({ name, ready, onDone }: { name: string; ready: boolean; onDone: () => void }) {
  const [pct, setPct] = useState(0);
  const readyRef = useRef(ready);
  readyRef.current = ready;

  useEffect(() => {
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const total = reduced ? 700 : 3000;
    const start = performance.now();
    let raf = 0, finished = false, shown = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / total);
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const cap = readyRef.current ? 100 : 92;
      shown = Math.min(cap, Math.max(shown, Math.round(eased * 100)), shown + 3 > cap ? cap : 100);
      if (readyRef.current && t >= 1) shown = Math.min(100, shown + 4);
      setPct(shown);
      if (shown >= 100) { if (!finished) { finished = true; window.setTimeout(onDone, reduced ? 80 : 420); } return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [onDone]);

  const tip = pct >= 92 && !ready ? "Contacting the guild hall…" : TIPS[Math.min(TIPS.length - 1, Math.floor((pct / 100) * (TIPS.length - 0.01)))];

  return (
    <div className="app-frame">
      <div className="app-shell splash-shell" role="status" aria-live="polite" aria-label="Loading DeadTime">
        <PixelScene kind="level" hero={{}} scale={3} heroScale={2} className="splash-scene" />
        <div className="splash-vignette" />
        <div className="splash-content">
          <div className="splash-title"><PixelTitle scale={9} /></div>
          <p className="splash-welcome">Welcome, <b>{name}</b></p>
          <div className="splash-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
            <div className="splash-bar-fill" style={{ width: `${pct}%` }}><i /></div>
            <div className="splash-bar-segments" />
          </div>
          <div className="splash-meta"><span>{tip}</span><b>{pct}%</b></div>
        </div>
      </div>
    </div>
  );
}
