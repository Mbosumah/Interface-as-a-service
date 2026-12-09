import type { CSSProperties, ReactNode } from "react";

import { C, LOGOS } from "@/data/world";
import { Glyph } from "@/components/iaas/glyph";

export const btnBase: CSSProperties = {
  font: "inherit",
  fontSize: 13.5,
  fontWeight: 600,
  borderRadius: 999,
  padding: "9px 16px",
  cursor: "pointer",
  border: "1px solid transparent",
  lineHeight: 1.2,
};
export const btnPrimary: CSSProperties = { ...btnBase, background: C.blue, color: "#fff", boxShadow: "0 4px 14px rgba(75,107,251,0.30)" };
export const btnQuiet: CSSProperties = { ...btnBase, background: "#fff", color: C.ink, border: `1px solid ${C.hair}` };
export const btnSmall: CSSProperties = { ...btnQuiet, fontSize: 12.5, padding: "6px 12px" };
export const cardS: CSSProperties = { background: "#fff", border: `1px solid ${C.hair}`, borderRadius: 20, boxShadow: "0 1px 2px rgba(22,24,29,0.03), 0 8px 24px rgba(22,24,29,0.04)" };
export const cardTitle: CSSProperties = { fontFamily: "var(--font-serif), Georgia, 'Iowan Old Style', Palatino, serif", fontSize: 22, fontWeight: 500, letterSpacing: "-0.02em", lineHeight: 1.25 };
export const eyebrow: CSSProperties = { fontSize: 11, fontWeight: 600, letterSpacing: 0.6, textTransform: "uppercase", color: C.ink3 };
export const linkBtn: CSSProperties = {
  font: "inherit",
  fontSize: 13,
  color: C.ink2,
  background: "transparent",
  border: "none",
  padding: 0,
  cursor: "pointer",
  textDecoration: "underline",
  textDecorationColor: C.hair,
  textUnderlineOffset: 4,
};

export function Svg({ children, size = 14, color = "currentColor", sw = 2 }: { children: ReactNode; size?: number; color?: string; sw?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}>
      {children}
    </svg>
  );
}

export function LockIcon({ size = 12, color = C.lock }: { size?: number; color?: string }) {
  return (
    <Svg size={size} color={color}>
      <rect x="5" y="11" width="14" height="9" rx="2.5" />
      <path d="M8 11V8a4 4 0 018 0v3" />
    </Svg>
  );
}

export function CheckIcon({ size = 12, color = "#fff" }: { size?: number; color?: string }) {
  return (
    <Svg size={size} color={color} sw={3}>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </Svg>
  );
}

export function ClockIcon({ size = 12, color = "#fff" }: { size?: number; color?: string }) {
  return (
    <Svg size={size} color={color} sw={2.4}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </Svg>
  );
}

export function Chevron({ open }: { open: boolean }) {
  return (
    <Svg size={14} color={C.ink2}>
      <path d={open ? "M6 15l6-6 6 6" : "M6 9l6 6 6-6"} />
    </Svg>
  );
}

export function Dots({ color }: { color: string }) {
  return (
    <span style={{ display: "inline-flex", gap: 3, alignItems: "center", marginLeft: 6 }}>
      {[0, 1, 2].map((i) => (
        <span key={i} style={{ width: 4, height: 4, borderRadius: "50%", background: color, animation: "iaasBounce 1.2s infinite", animationDelay: `${i * 0.15}s` }} />
      ))}
    </span>
  );
}

export function AgentBadge() {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 3, background: C.blueTint, color: C.blueDeep, border: `1px solid ${C.blueMid}`, fontSize: 10, fontWeight: 700, letterSpacing: 0.3, borderRadius: 999, padding: "1px 7px", lineHeight: 1.5 }}>
      Agent
    </span>
  );
}

export function DemoTag({ children }: { children?: ReactNode }) {
  return (
    <span style={{ fontSize: 10.5, fontWeight: 600, color: C.ink3, border: `1px dashed ${C.hair}`, borderRadius: 999, padding: "1px 7px", whiteSpace: "nowrap" }}>
      {children || "Demo data"}
    </span>
  );
}

export function Switch({ on, onChange, label, disabled, sub }: { on: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean; sub?: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={() => onChange(!on)} style={{ display: "flex", alignItems: "center", gap: 10, background: "transparent", border: "none", padding: 0, cursor: disabled ? "default" : "pointer", textAlign: "left", opacity: disabled ? 0.8 : 1 }}>
      <span style={{ width: 38, height: 22, borderRadius: 999, background: on ? C.blue : C.hair, position: "relative", flex: "none" }}>
        <span style={{ position: "absolute", top: 2, left: on ? 18 : 2, width: 18, height: 18, borderRadius: "50%", background: "#fff", boxShadow: "0 1px 3px rgba(0,0,0,.25)", transition: "left .2s" }} />
      </span>
      <span>
        <span style={{ fontSize: 13.5, fontWeight: 600, color: C.ink }}>{label}</span>
        {sub ? <span style={{ display: "block", fontSize: 12, color: C.ink2, fontWeight: 400 }}>{sub}</span> : null}
      </span>
    </button>
  );
}

export function Box({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="checkbox" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} style={{ width: 20, height: 20, borderRadius: 6, border: `1.5px solid ${on ? C.blue : C.hair}`, background: on ? C.blue : "#fff", display: "inline-flex", alignItems: "center", justifyContent: "center", cursor: "pointer", padding: 0, flex: "none" }}>
      {on ? <CheckIcon size={12} /> : null}
    </button>
  );
}

export function Tabs<T extends string>({ options, value, onChange }: { options: { v: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div style={{ display: "inline-flex", flexWrap: "wrap", gap: 4, background: C.hair2, padding: 3, borderRadius: 999 }}>
      {options.map((option) => (
        <button key={option.v} type="button" onClick={() => onChange(option.v)} style={{ border: "none", cursor: "pointer", borderRadius: 999, padding: "6px 13px", fontSize: 12.5, fontWeight: 600, background: value === option.v ? "#fff" : "transparent", color: value === option.v ? C.ink : C.ink2, boxShadow: value === option.v ? "0 1px 3px rgba(22,24,29,.12)" : "none" }}>
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function Stack({ keys, size = 28, grey }: { keys: string[]; size?: number; grey?: boolean }) {
  return (
    <span style={{ display: "inline-flex", gap: 5, alignItems: "center", flexWrap: "wrap" }}>
      {keys.map((key, index) => (
        <span key={key + index} title={LOGOS[key] || ""} style={{ display: "inline-flex" }}>
          <Glyph k={key} size={size} grey={grey} />
        </span>
      ))}
    </span>
  );
}
