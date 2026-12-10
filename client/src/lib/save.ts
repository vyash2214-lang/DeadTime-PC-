import { api } from "./api";
import { migrate, newGame, type Game } from "./game";

/** Local cache + cloud sync for a game save. Guests are local-only. */
export type Owner = { id: string; guest?: boolean };
type Cached = { t: number; data: Game };
const key = (id: string) => `deadtime-save-v2:${id}`;

export function readLocal(owner: Owner): Cached | null {
  try {
    const raw = localStorage.getItem(key(owner.id));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Cached;
    const game = migrate(parsed.data);
    return game ? { t: parsed.t ?? 0, data: game } : null;
  } catch { return null; }
}
export function writeLocal(owner: Owner, game: Game) {
  try { localStorage.setItem(key(owner.id), JSON.stringify({ t: Date.now(), data: game } satisfies Cached)); } catch { /* storage full/blocked */ }
}
export function clearLocal(owner: Owner) { try { localStorage.removeItem(key(owner.id)); } catch { /* ignore */ } }

/** Load the freshest save: cloud vs. local cache (whichever was written last). */
export async function loadGame(owner: Owner): Promise<{ game: Game; source: "cloud" | "local" | "new"; offline: boolean }> {
  const local = readLocal(owner);
  if (owner.guest) return local ? { game: local.data, source: "local", offline: false } : { game: newGame(), source: "new", offline: false };
  const res = await api.loadSave();
  if (!res.ok) return local ? { game: local.data, source: "local", offline: true } : { game: newGame(), source: "new", offline: true };
  const cloud = res.data.data ? migrate(res.data.data) : null;
  if (cloud && (!local || res.data.updatedAt >= local.t - 2000)) return { game: cloud, source: "cloud", offline: false };
  if (local) return { game: local.data, source: "local", offline: false };
  return { game: cloud ?? newGame(), source: cloud ? "cloud" : "new", offline: false };
}
