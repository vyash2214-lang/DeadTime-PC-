import { ArrowLeft, ArrowRight, Backpack, Home as HomeIcon, ScrollText, Settings, Sparkles, UserRound, X } from "lucide-react";
import type { ReactNode } from "react";
import { PixelIcon } from "@/components/pixel";
import type { Derived, Game, Result } from "@/lib/game";
import { GEAR_BY_ID, RARITY_COLOR, type GearItem } from "@/lib/rpg";

export type Screen = "home" | "quests" | "skills" | "inventory" | "avatar" | "tree" | "dungeon" | "pomodoro" | "world";

export type Ctx = {
  g: Game;
  d: Derived;
  today: string;
  apply: (r: Result) => void;
  set: (g: Game) => void;
  notify: (msg: string) => void;
  go: (s: Screen) => void;
  openQuest: (id?: string) => void;
  openSettings: () => void;
};

export const formatTime = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
export const formatShortDate = (v?: string) => (v ? new Date(v).toLocaleDateString(undefined, { month: "short", day: "numeric" }) : "");

export function ProgressBar({ value, max, tone = "green", label }: { value: number; max: number; tone?: "green" | "gold" | "purple" | "red"; label?: string }) {
  return <div className={`progress ${tone}`} role="progressbar" aria-valuenow={Math.round(value)} aria-valuemax={max} aria-label={label}><span style={{ width: `${Math.min(100, Math.max(0, (value / Math.max(1, max)) * 100))}%` }} /></div>;
}

export function StatChip({ icon, value, tone = "gold", title }: { icon: ReactNode; value: ReactNode; tone?: "gold" | "purple" | "green"; title?: string }) {
  return <span className={`stat-chip ${tone}`} title={title}>{icon}<b>{value}</b></span>;
}

export function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return <div className="section-header"><h2>{title}</h2>{action && <button className="text-action" onClick={onAction}>{action} <ArrowRight size={13} /></button>}</div>;
}

export function TopBar({ title, onBack, c }: { title: string; onBack?: () => void; c: Ctx }) {
  return <div className="topbar">{onBack ? <button className="icon-button" onClick={onBack} aria-label="Back"><ArrowLeft size={18} /></button> : <span className="topbar-logo"><PixelIcon name="star" scale={1.5} outline={false} /></span>}<h1>{title}</h1><div className="topbar-right"><StatChip icon={<PixelIcon name="gem" scale={1} />} value={c.g.profile.gems} tone="purple" title="Gems" /><button className="icon-button" aria-label="Settings" onClick={c.openSettings}><Settings size={18} /></button></div></div>;
}

export function BottomNav({ screen, onNavigate }: { screen: Screen; onNavigate: (s: Screen) => void }) {
  const items: { key: Screen; label: string; icon: ReactNode }[] = [
    { key: "home", label: "Home", icon: <HomeIcon size={18} /> },
    { key: "quests", label: "Quests", icon: <ScrollText size={18} /> },
    { key: "skills", label: "Skills", icon: <Sparkles size={18} /> },
    { key: "inventory", label: "Inventory", icon: <Backpack size={18} /> },
    { key: "avatar", label: "Avatar", icon: <UserRound size={18} /> },
  ];
  const active = screen === "tree" ? "skills" : ["dungeon", "pomodoro", "world"].includes(screen) ? "home" : screen;
  return <nav className="bottom-nav" aria-label="Primary navigation">{items.map(i => <button key={i.key} className={active === i.key ? "active" : ""} aria-current={active === i.key ? "page" : undefined} onClick={() => onNavigate(i.key)}>{i.icon}<span>{i.label}</span></button>)}</nav>;
}

export function Modal({ title, eyebrow, onClose, children, className = "" }: { title: string; eyebrow?: string; onClose: () => void; children: ReactNode; className?: string }) {
  return <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={title} onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}><div className={`quest-modal ${className}`}><div className="modal-header"><div>{eyebrow && <span className="eyebrow">{eyebrow}</span>}<h2>{title}</h2></div><button className="icon-button" onClick={onClose} aria-label="Close"><X size={18} /></button></div>{children}</div></div>;
}

export function statChips(item: GearItem) {
  const s = item.stats, out: string[] = [];
  if (s.atk) out.push(`+${s.atk} ATK`); if (s.def) out.push(`+${s.def} DEF`); if (s.hp) out.push(`+${s.hp} HP`); if (s.crit) out.push(`+${s.crit}% CRIT`); if (s.luck) out.push(`+${s.luck} LUCK`);
  return out;
}

export function ItemCard({ item, children, onClick, selected, compact }: { item: GearItem; children?: ReactNode; onClick?: () => void; selected?: boolean; compact?: boolean }) {
  const color = RARITY_COLOR[item.rarity];
  const Tag = onClick ? "button" : "div";
  return <Tag className={`item-card ${selected ? "selected" : ""} ${compact ? "compact" : ""}`} style={{ ["--rc" as string]: color }} onClick={onClick}>
    <span className="item-icon"><PixelIcon name={item.icon} scale={compact ? 2 : 2.5} /></span>
    <span className="item-body"><strong>{item.name}</strong><em style={{ color }}>{item.rarity} · {item.slot}</em><small>{statChips(item).join("  ")}</small></span>
    {children && <span className="item-actions">{children}</span>}
  </Tag>;
}

export const itemById = (id: string | null) => (id ? GEAR_BY_ID[id] : undefined);
