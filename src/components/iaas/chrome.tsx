"use client";

import type { ReactNode } from "react";

import { C, IDS, PERSONAS, SCENARIOS, pendingOf, trayStatus, type View } from "@/data/world";
import { CheckIcon, Chevron, Svg, cardS } from "@/components/iaas/bits";
import { useIaas } from "@/components/iaas/provider";

function Mark() {
  return (
    <span style={{ width: 28, height: 28, borderRadius: 9, background: C.blue, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
      <Svg size={15} color="#fff">
        <circle cx="6" cy="12" r="2" />
        <circle cx="18" cy="6" r="2" />
        <circle cx="18" cy="18" r="2" />
        <path d="M8 11l8-4M8 13l8 4" />
      </Svg>
    </span>
  );
}

export function Header() {
  const iaas = useIaas();
  const tray = IDS.filter((id) => iaas.runs[id].t >= 0 && SCENARIOS[id].endLabel !== "").map((id) => ({
    id,
    scenario: SCENARIOS[id],
    run: iaas.runs[id],
    status: trayStatus(SCENARIOS[id], iaas.runs[id]),
  }));
  const active = tray.filter((item) => item.run.playing);
  const danaWaiting = IDS.filter((id) => {
    const gate = pendingOf(SCENARIOS[id], iaas.runs[id].t, iaas.runs[id].dec);
    return Boolean(gate && gate.owner === "dana");
  });
  const link = (view: View, label: string, onClick?: () => void) => (
    <button
      key={label}
      type="button"
      data-testid={`nav-${view}`}
      onClick={() => {
        iaas.closeMenus();
        onClick?.();
        iaas.go(view);
      }}
      style={{ font: "inherit", fontSize: 13, background: "transparent", border: "none", borderBottom: `1.5px solid ${iaas.view === view ? C.blue : "transparent"}`, padding: "4px 0", cursor: "pointer", color: iaas.view === view ? C.ink : C.ink3, fontWeight: iaas.view === view ? 600 : 500 }}
    >
      {label}
    </button>
  );
  return (
    <header style={{ display: "flex", alignItems: "center", gap: 20, flexWrap: "wrap", justifyContent: "space-between" }}>
      <button type="button" onClick={() => { iaas.closeMenus(); iaas.go("run"); }} aria-label="Home" style={{ font: "inherit", display: "flex", alignItems: "center", gap: 10, background: "transparent", border: "none", padding: 0, cursor: "pointer", color: C.ink }}>
        <Mark />
        <b style={{ fontSize: 15, letterSpacing: -0.2, fontWeight: 600 }}>Interface as a Service</b>
      </button>
      <div style={{ display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap" }}>
        {iaas.persona === "dana" ? link("inbox", `Waiting on me${danaWaiting.length ? ` · ${danaWaiting.length}` : ""}`) : null}
        {link("plays", "Team plays")}
        {link("agents", "Agent library")}
        {link("setup", "Setup")}
        {link("admin", "Insights", () => iaas.setPersona("admin"))}
        <button type="button" data-testid="nav-skins" onClick={() => { iaas.closeMenus(); iaas.setSkinsOpen(true); }} aria-haspopup="dialog" style={{ font: "inherit", fontSize: 13, background: "transparent", border: "none", padding: "4px 0", cursor: "pointer", color: C.ink3, fontWeight: 500, display: "inline-flex", alignItems: "center", gap: 5 }}>
          <Svg size={13} sw={1.8}>
            <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" />
          </Svg>
          Skins
          <span style={{ fontSize: 9.5, fontWeight: 600, letterSpacing: 0.3, color: C.ink3, background: C.hair2, border: `1px solid ${C.hair}`, borderRadius: 999, padding: "1px 6px" }}>Soon</span>
        </button>
        {active.length ? (
          <span style={{ position: "relative" }}>
            <button type="button" onClick={iaas.toggleTray} aria-expanded={iaas.trayOpen} style={{ font: "inherit", fontSize: 12.5, fontWeight: 600, background: "#fff", border: `1px solid ${C.hair}`, borderRadius: 999, padding: "5px 12px", cursor: "pointer" }}>
              {active.length} running
            </button>
            {iaas.trayOpen ? (
              <div style={{ position: "absolute", top: "calc(100% + 8px)", right: 0, zIndex: 30, width: 320, background: "#fff", border: `1px solid ${C.hair}`, borderRadius: 16, boxShadow: cardS.boxShadow, padding: 12 }}>
                {tray.map((item) => (
                  <button key={item.id} type="button" onClick={() => { iaas.choose(item.id, true); iaas.closeMenus(); }} style={{ font: "inherit", display: "block", width: "100%", textAlign: "left", background: "transparent", border: "none", padding: "8px 4px", cursor: "pointer" }}>
                    <b>{item.scenario.chip}</b>
                    <span style={{ display: "block", fontSize: 12, color: C.ink3 }}>{item.status.label}</span>
                  </button>
                ))}
              </div>
            ) : null}
          </span>
        ) : null}
        <span style={{ position: "relative" }}>
          <button type="button" data-testid="user-menu" onClick={iaas.toggleUserMenu} aria-expanded={iaas.userMenu} style={{ font: "inherit", fontSize: 13, background: "transparent", border: "none", cursor: "pointer", display: "inline-flex", gap: 6, alignItems: "center", color: C.ink2, padding: 0 }}>
            <span style={{ color: C.ink3 }}>Signed in as</span>
            <b style={{ color: C.ink, fontWeight: 600 }}>{iaas.personaObj.name}</b>
            <Chevron open={iaas.userMenu} />
          </button>
          {iaas.userMenu ? (
            <div data-testid="user-menu-panel" style={{ position: "absolute", top: "calc(100% + 10px)", right: 0, zIndex: 30, width: 280, background: "#fff", border: `1px solid ${C.hair}`, borderRadius: 16, boxShadow: cardS.boxShadow, padding: 8 }}>
              <div style={{ ...menuLabel }}>Demo as</div>
              {PERSONAS.map((person) => (
                <button key={person.id} type="button" data-testid={`persona-${person.id}`} onClick={() => { iaas.setPersona(person.id); iaas.closeMenus(); }} style={{ font: "inherit", display: "flex", width: "100%", alignItems: "center", gap: 10, textAlign: "left", background: iaas.persona === person.id ? C.blueTint : "transparent", border: "none", borderRadius: 10, padding: "8px 10px", cursor: "pointer" }}>
                  <span style={{ flex: 1, fontSize: 13 }}>
                    <b>{person.name}</b>
                    <span style={{ display: "block", fontSize: 12, color: C.ink3 }}>{person.role}</span>
                  </span>
                  {iaas.persona === person.id ? <CheckIcon size={13} color={C.blue} /> : null}
                </button>
              ))}
              {tray.length ? <div style={{ ...menuLabel }}>Recent runs</div> : null}
              {tray.map((item) => (
                <button key={item.id} type="button" onClick={() => { iaas.choose(item.id, true); iaas.closeMenus(); }} style={menuRow}>
                  {item.scenario.chip}
                  <span style={{ display: "block", fontSize: 11.5, color: C.ink3 }}>{item.status.label}</span>
                </button>
              ))}
              <button type="button" style={menuRow} onClick={() => { iaas.go("inbox"); iaas.closeMenus(); }}>
                Waiting on me
              </button>
              <button type="button" style={menuRow} onClick={() => { iaas.go("access"); iaas.closeMenus(); }}>
                My access
              </button>
            </div>
          ) : null}
        </span>
      </div>
    </header>
  );
}

const menuLabel = { fontSize: 11, fontWeight: 600, letterSpacing: 0.6, textTransform: "uppercase" as const, color: C.ink3, padding: "8px 10px 4px" };
const menuRow = { font: "inherit", fontSize: 13, display: "block", width: "100%", textAlign: "left" as const, background: "transparent", border: "none", borderRadius: 10, padding: "8px 10px", cursor: "pointer", color: C.ink };

function fig(x: number, y: number, color: string, scale: number) {
  return (
    <g transform={`translate(${x},${y}) scale(${scale})`}>
      <circle cx="0" cy="-15" r="5.5" fill={color} />
      <rect x="-6" y="-8" width="12" height="16" rx="6" fill={color} />
    </g>
  );
}

export function SkinsModal() {
  const iaas = useIaas();
  if (!iaas.skinsOpen) return null;
  const skins: { k: string; name: string; sub: string; tag: string; bg: string; art: ReactNode }[] = [
    {
      k: "clean",
      name: "Clean",
      sub: "The view you have now. Tools and agents as quiet cards.",
      tag: "Current",
      bg: "#F6F8FF",
      art: (
        <svg viewBox="0 0 200 110" width="100%" height="100%" aria-hidden="true">
          <rect x="22" y="24" width="70" height="26" rx="9" fill="#fff" stroke="#DCE3F5" />
          <circle cx="36" cy="37" r="6" fill="#4B6BFB" />
          <rect x="48" y="33" width="34" height="4" rx="2" fill="#C9D1E6" />
          <rect x="108" y="24" width="70" height="26" rx="9" fill="#fff" stroke="#DCE3F5" />
          <circle cx="122" cy="37" r="6" fill="#E9A23B" />
          <rect x="64" y="64" width="72" height="26" rx="9" fill="#fff" stroke="#DCE3F5" />
          <circle cx="78" cy="77" r="6" fill="#16181D" />
        </svg>
      ),
    },
    {
      k: "bench",
      name: "Sports bench",
      sub: "Agents are players on the bench. You are the coach.",
      tag: "Coming soon",
      bg: "#EEF8F1",
      art: (
        <svg viewBox="0 0 200 110" width="100%" height="100%" aria-hidden="true">
          <rect x="0" y="78" width="200" height="32" fill="#DDF0E3" />
          <rect x="26" y="66" width="104" height="6" rx="3" fill="#B9855A" />
          {fig(44, 63, "#4B6BFB", 1)}
          {fig(66, 63, "#E9A23B", 1)}
          {fig(88, 63, "#16A37F", 1)}
          {fig(160, 82, "#16181D", 1.35)}
        </svg>
      ),
    },
    {
      k: "hood",
      name: "Neighborhood",
      sub: "Agents are little characters going about a neighborhood.",
      tag: "Coming soon",
      bg: "#FFF6EC",
      art: (
        <svg viewBox="0 0 200 110" width="100%" height="100%" aria-hidden="true">
          <rect x="18" y="52" width="40" height="36" rx="3" fill="#fff" stroke="#EBD9BF" />
          <path d="M14 54 L38 34 L62 54 Z" fill="#F2B79A" />
          <rect x="76" y="58" width="36" height="30" rx="3" fill="#fff" stroke="#EBD9BF" />
          <path d="M72 60 L94 42 L116 60 Z" fill="#A9C7F5" />
          <rect x="132" y="50" width="44" height="38" rx="3" fill="#fff" stroke="#EBD9BF" />
          <path d="M128 52 L154 30 L180 52 Z" fill="#BFA8F0" />
          {fig(60, 100, "#4B6BFB", 0.8)}
          {fig(122, 100, "#E9A23B", 0.8)}
        </svg>
      ),
    },
    {
      k: "court",
      name: "Royal court",
      sub: "Agents are advisors at court. You are on the throne.",
      tag: "Coming soon",
      bg: "#F5F0FB",
      art: (
        <svg viewBox="0 0 200 110" width="100%" height="100%" aria-hidden="true">
          <path d="M84 90 V44 Q100 28 116 44 V90 Z" fill="#E3C46A" />
          {fig(38, 92, "#4B6BFB", 1)}
          {fig(62, 92, "#E9A23B", 1)}
          {fig(138, 92, "#16A37F", 1)}
          {fig(162, 92, "#D9534F", 1)}
        </svg>
      ),
    },
  ];
  return (
    <div role="dialog" aria-modal="true" aria-label="Skins" data-testid="skins-modal" onClick={() => iaas.setSkinsOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 80, background: "rgba(22,24,29,.28)", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
      <div onClick={(event) => event.stopPropagation()} style={{ position: "relative", width: "100%", maxWidth: 760, maxHeight: "100%", overflowY: "auto", background: "#fff", border: `1px solid ${C.hair}`, borderRadius: 22, boxShadow: "0 30px 80px rgba(22,24,29,.22)", padding: "28px 28px 22px" }}>
        <button type="button" autoFocus onClick={() => iaas.setSkinsOpen(false)} aria-label="Close" style={{ position: "absolute", top: 16, right: 16, width: 30, height: 30, borderRadius: 999, border: `1px solid ${C.hair}`, background: "#fff", cursor: "pointer" }}>
          ×
        </button>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <h2 style={{ margin: 0, fontWeight: 600, fontSize: 22, letterSpacing: -0.3 }}>Skins</h2>
          <span style={{ fontSize: 10.5, fontWeight: 600, color: C.ink2, background: C.hair2, border: `1px solid ${C.hair}`, borderRadius: 999, padding: "2px 8px" }}>Coming soon</span>
        </div>
        <div style={{ fontSize: 14, color: C.ink2, margin: "6px 0 18px", maxWidth: 520 }}>Choose how you see your agents. Same agents, same permissions — just your view.</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12 }}>
          {skins.map((skin) => (
            <div key={skin.k} aria-disabled="true" style={{ border: skin.k === "clean" ? `1.5px solid ${C.blue}` : `1px solid ${C.hair}`, borderRadius: 16, overflow: "hidden", background: "#fff" }}>
              <div style={{ background: skin.bg, height: 104 }}>{skin.art}</div>
              <div style={{ padding: "10px 12px 12px", display: "grid", gap: 4 }}>
                <b style={{ fontSize: 14.5 }}>{skin.name}</b>
                <span style={{ fontSize: 11.5, color: C.ink3, lineHeight: 1.35, minHeight: 46 }}>{skin.sub}</span>
                <span style={{ justifySelf: "start", fontSize: 10.5, fontWeight: 600, borderRadius: 999, padding: "2px 8px", color: skin.k === "clean" ? C.blueDeep : C.ink2, background: skin.k === "clean" ? C.blueTint : C.hair2, border: `1px solid ${skin.k === "clean" ? C.blueMid : C.hair}` }}>{skin.tag}</span>
              </div>
            </div>
          ))}
        </div>
        <div style={{ fontSize: 12, color: C.ink3, marginTop: 16 }}>Admins can turn skins off. Labels and approvals never change.</div>
      </div>
    </div>
  );
}
