"use client";

import type { CSSProperties, ReactNode } from "react";

import {
  AGENTS,
  C,
  TOOLDOC,
  VBH,
  clamp01,
  ctrlPoint,
  detailOf,
  fillText,
  holdOn,
  nodeOf,
  nodeState,
  quadPt,
  stepStatus,
  type Detail,
  type NodeDef,
  type NodeState,
} from "@/data/world";
import { AgentBadge, CheckIcon, ClockIcon, Dots, LockIcon, btnSmall, cardS, eyebrow } from "@/components/iaas/bits";
import { Glyph, PASTELS } from "@/components/iaas/glyph";
import { useIaas } from "@/components/iaas/provider";

const STATE_TEXT: Record<NodeState, string> = {
  idle: "Not started",
  queued: "Queued",
  working: "Working now",
  needs: "Needs a person",
  held: "Waiting on a person",
  sched: "Scheduled",
  notified: "Notified",
  done: "Done",
  standby: "Standing by",
  locked: "Locked for you",
  skipped: "Skipped",
};

function NodeView({ n, state, bubble, chip, sel, onPick }: { n: NodeDef; state: NodeState; bubble: string; chip: string; sel: boolean; onPick: () => void }) {
  const locked = state === "locked";
  const dim = state === "queued" || state === "skipped" || state === "idle";
  const ring = state === "working" || state === "needs" ? C.blue : state === "held" || state === "sched" || state === "notified" ? C.blueMid : "transparent";
  const badge =
    state === "done" ? (
      <span style={{ background: "#fff", border: `1px solid ${C.hair}`, display: "flex", width: "100%", height: "100%", alignItems: "center", justifyContent: "center", animation: "iaasPop .35s ease" }}>
        <CheckIcon size={11} color={C.ink2} />
      </span>
    ) : state === "notified" ? (
      <span style={{ background: C.blue }}>
        <CheckIcon size={11} />
      </span>
    ) : state === "needs" || state === "held" || state === "sched" ? (
      <span style={{ background: C.blue }}>
        <ClockIcon size={11} />
      </span>
    ) : locked ? (
      <span style={{ background: C.lock }}>
        <LockIcon size={10} color="#fff" />
      </span>
    ) : null;
  return (
    <div style={{ position: "absolute", left: `${n.x / 10}%`, top: `${(n.y / VBH) * 100}%`, width: 150, transform: "translate(-50%,-32px)", textAlign: "center", zIndex: sel ? 3 : 2 }}>
      {bubble ? (
        <div style={{ position: "absolute", bottom: "100%", left: n.x < 160 ? 28 : n.x > 840 ? "auto" : "50%", right: n.x > 840 ? 4 : "auto", transform: n.x < 160 || n.x > 840 ? "none" : "translateX(-50%)", marginBottom: 12, background: "#fff", border: `1px solid ${state === "working" ? C.blueMid : C.hair}`, borderRadius: 12, padding: "5px 10px", fontSize: 11.5, color: C.ink, boxShadow: "0 4px 14px rgba(22,24,29,.08)", width: "max-content", maxWidth: 200, animation: "iaasRise .25s ease", zIndex: 4 }}>
          {bubble}
          {state === "working" ? <Dots color={C.blue} /> : null}
        </div>
      ) : null}
      <button type="button" onClick={onPick} aria-label={`${n.name}${n.kind === "agent" ? ", agent" : ""}`} style={{ all: "unset", cursor: "pointer", display: "block", margin: "0 auto", position: "relative", width: 64, height: 64 }}>
        {ring !== "transparent" ? (
          <span style={{ position: "absolute", inset: 0, borderRadius: n.kind === "you" || n.kind === "person" ? "50%" : 20, border: `2px solid ${ring}`, animation: state === "working" ? "iaasRing 1.8s ease-out infinite" : state === "needs" ? "iaasRing 2.6s ease-out infinite" : "none" }} />
        ) : null}
        <span style={{ position: "absolute", left: 4, top: 4, borderRadius: n.kind === "you" || n.kind === "person" ? "50%" : 18, boxShadow: sel ? "0 0 0 3px rgba(75,107,251,.18)" : "0 4px 14px rgba(22,24,29,.06)", opacity: dim ? 0.5 : 1, lineHeight: 0 }}>
          <Glyph k={n.logo} size={56} grey={locked} initials={n.initials} />
        </span>
        {badge ? (
          <span style={{ position: "absolute", top: -2, right: -2, width: 20, height: 20, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", border: "2px solid #fff", boxSizing: "border-box", overflow: "hidden" }}>{badge}</span>
        ) : null}
      </button>
      <div style={{ marginTop: 7, display: "flex", flexDirection: "column", alignItems: "center", gap: 3, opacity: dim && state !== "idle" ? 0.7 : 1 }}>
        <span style={{ fontSize: 12.5, fontWeight: 600, color: locked ? C.ink3 : C.ink }}>{n.name}</span>
        <span style={{ fontSize: 11, color: n.kind === "agent" ? C.blueDeep : C.ink3 }}>{n.kind === "agent" ? n.team || `Built by ${n.builtBy}` : n.role}</span>
        {n.tag && (sel || n.tagTone === "lock") ? (
          <span style={{ fontSize: 10.5, color: C.ink3, display: "inline-flex", gap: 3, alignItems: "center" }}>
            {n.tagTone === "lock" ? <LockIcon size={10} /> : null}
            {n.tag}
          </span>
        ) : null}
        {state === "needs" ? <span style={{ fontSize: 11, fontWeight: 600, color: C.blueDeep }}>{n.kind === "you" ? "Needs you" : `Needs ${n.name.split(" ")[0]}`}</span> : null}
        {(state === "held" || state === "sched" || state === "notified") && chip ? <span style={{ fontSize: 11, fontWeight: 600, color: C.blueDeep }}>{chip}</span> : null}
        {state === "queued" ? <span style={{ fontSize: 11, color: C.ink3 }}>queued</span> : null}
      </div>
    </div>
  );
}

function filled(detail: Detail, fill: (text: string) => string): Detail {
  return { ...detail, summary: fill(detail.summary), did: detail.did.map(fill), changed: detail.changed.map(fill) };
}

export function WorkView() {
  const iaas = useIaas();
  const { sc, runs, scId, fill, started, finished, workOpen, workTab, setWorkTab, sel, setSel, drawer, setDrawer, showPerm, setShowPerm } = iaas;
  const rs = runs[scId];
  const pending = sc.gates.find((gate) => !rs.dec[gate.id] && rs.t >= gate.at - 0.0001);
  const liveEdges = started ? sc.edges.filter((edge) => rs.t >= edge.w0 && !(edge.gate && rs.dec[edge.gate] === "decline")) : [];
  const lastEdge = liveEdges.length && !finished && !pending ? liveEdges[liveEdges.length - 1] : undefined;
  const shortName = (id: string) => {
    const node = nodeOf(sc, id);
    return node.kind === "you" ? node.name.split(" ")[0] : node.name.replace(/ agent$/, "");
  };

  const legendItem = (node: ReactNode, text: string) => (
    <span style={{ display: "inline-flex", gap: 6, alignItems: "center", fontSize: 12, color: C.ink2 }}>
      {node}
      {text}
    </span>
  );

  const tab = (value: "map" | "handoffs" | "timeline", label: string) => (
    <button key={value} type="button" onClick={() => setWorkTab(value)} style={{ font: "inherit", fontSize: 13, background: "transparent", border: "none", borderBottom: `1.5px solid ${workTab === value ? C.ink : "transparent"}`, padding: "3px 0", cursor: "pointer", color: workTab === value ? C.ink : C.ink3, fontWeight: workTab === value ? 600 : 500 }}>
      {label}
    </button>
  );

  const selected = nodeOf(sc, sel) || sc.nodes[1];
  const libraryAgent = AGENTS.find((agent) => agent.id === selected.id);
  const detail = filled(detailOf(sc, selected.id, rs.dec), (text) => fillText(text, iaas.persona, rs.dec));
  const selectedState = nodeState(sc, selected, rs.t, rs.dec);
  const doc = TOOLDOC[selected.logo];
  const can = detail.can || doc?.can || [];
  const ask = detail.ask || doc?.ask || [];
  const never = detail.never || doc?.never || [];
  const share = sc.share[selected.id];
  const active = selectedState !== "idle" && selectedState !== "queued" && selectedState !== "locked";
  const list = (title: string, items: string[]) =>
    items.length ? (
      <div>
        <div style={eyebrow}>{title}</div>
        {items.map((item) => (
          <div key={item} style={{ fontSize: 13, marginTop: 5 }}>
            • {item}
          </div>
        ))}
      </div>
    ) : null;

  return (
    <>
      <div style={{ display: "grid", gridTemplateRows: workOpen ? "1fr" : "0fr", transition: "grid-template-rows .5s ease" }}>
        <div style={{ overflow: "hidden", minHeight: 0 }}>
          <div data-testid="work-view" style={{ ...cardS, padding: 22, marginTop: 4 }}>
            <div style={{ display: "flex", gap: 18, alignItems: "center", marginBottom: 10 }}>
              {tab("map", "Map")}
              {tab("handoffs", "Handoffs")}
              {tab("timeline", "Timeline")}
            </div>
            {workTab === "map" ? (
              <div>
                <div style={{ display: "flex", gap: 14, flexWrap: "wrap", alignItems: "center", marginBottom: 10 }}>
                  {legendItem(<span style={{ width: 14, height: 14, borderRadius: 4, border: `1px solid ${C.hair}`, background: "#fff", display: "inline-block" }} />, "Tool")}
                  {legendItem(<span style={{ width: 14, height: 14, borderRadius: 4, border: `1.5px solid ${C.blue}`, background: "#fff", display: "inline-block", boxSizing: "border-box" }} />, "Team agent")}
                  {legendItem(<span style={{ width: 14, height: 14, borderRadius: "50%", background: PASTELS[2].bg, display: "inline-block" }} />, "Person")}
                  <span style={{ width: 1, height: 14, background: C.hair }} />
                  {legendItem(<span style={{ width: 10, height: 10, borderRadius: "50%", border: `2px solid ${C.blue}`, display: "inline-block" }} />, "Working")}
                  {legendItem(<span style={{ width: 14, height: 14, borderRadius: "50%", background: "#fff", border: `1px solid ${C.hair}`, display: "inline-flex", alignItems: "center", justifyContent: "center", boxSizing: "border-box" }}><CheckIcon size={9} color={C.ink2} /></span>, "Done")}
                  {legendItem(<span style={{ width: 14, height: 14, borderRadius: "50%", background: C.blue, display: "inline-flex", alignItems: "center", justifyContent: "center" }}><ClockIcon size={9} /></span>, "Needs a person · Scheduled")}
                  {legendItem(<LockIcon size={12} />, "Blocked")}
                </div>
                <div style={{ overflowX: "auto", paddingBottom: 34 }}>
                  <div style={{ position: "relative", minWidth: 820, aspectRatio: `1000 / ${VBH}`, marginTop: 38 }}>
                    <svg viewBox={`0 0 1000 ${VBH}`} preserveAspectRatio="none" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}>
                      {sc.edges
                        .filter((edge) => !(edge.gate && rs.dec[edge.gate] === "decline"))
                        .map((edge) => {
                          const from = nodeOf(sc, edge.from);
                          const to = nodeOf(sc, edge.to);
                          const control = ctrlPoint(from, to, edge.bend);
                          const progress = !started ? 0 : clamp01((rs.t - edge.w0) / (edge.w1 - edge.w0));
                          const moving = started && rs.t >= edge.w0 && rs.t < edge.w1;
                          const dot = quadPt(from, to, control, progress);
                          return (
                            <g key={edge.id}>
                              <path d={`M${from.x},${from.y} Q${control.x},${control.y} ${to.x},${to.y}`} fill="none" stroke={C.hair} strokeWidth={1} strokeDasharray="3 5" />
                              {progress > 0 ? (
                                <path d={`M${from.x},${from.y} Q${control.x},${control.y} ${to.x},${to.y}`} fill="none" stroke={moving ? C.blue : C.blueMid} strokeWidth={moving ? 1.6 : 1.2} pathLength={1} strokeDasharray="1" strokeDashoffset={1 - progress} />
                              ) : null}
                              {moving ? <circle cx={dot.x} cy={dot.y} r={4.5} fill={C.blue} /> : null}
                            </g>
                          );
                        })}
                    </svg>
                    {sc.nodes.map((node) => {
                      const state = nodeState(sc, node, rs.t, rs.dec);
                      const bubble = state === "needs" && pending && node.kind === "person" && pending.tool === node.id ? fill(pending.bubble) : "";
                      const hold = holdOn(sc, node.id, rs.t, rs.dec);
                      const chip = hold && (state === "held" || state === "sched" || state === "notified") ? hold.label : "";
                      return <NodeView key={node.id} n={node} state={state} bubble={bubble} chip={chip} sel={sel === node.id && drawer} onPick={() => { setSel(node.id); setDrawer(true); }} />;
                    })}
                    {lastEdge ? (
                      <div style={{ position: "absolute", left: "50%", top: -30, transform: "translateX(-50%)", zIndex: 5, background: "#fff", border: `1px solid ${C.blueMid}`, borderRadius: 10, padding: "4px 9px", fontSize: 11.5, color: C.ink, boxShadow: "0 4px 14px rgba(22,24,29,.08)", maxWidth: 560, width: "max-content", pointerEvents: "none" }}>
                        <b style={{ fontWeight: 600, color: C.blueDeep }}>
                          {shortName(lastEdge.from)} → {shortName(lastEdge.to)}:
                        </b>{" "}
                        {fill(lastEdge.caption)}
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            ) : null}
            {workTab === "handoffs" ? (
              liveEdges.length ? (
                <div style={{ border: `1px solid ${C.hair}`, borderRadius: 14, maxHeight: 220, overflowY: "auto" }}>
                  {liveEdges
                    .slice()
                    .reverse()
                    .map((edge, index) => (
                      <div key={edge.id} style={{ display: "flex", gap: 8, alignItems: "center", padding: "7px 12px", borderTop: index ? `1px solid ${C.hair2}` : "none", fontSize: 12.5 }}>
                        <Glyph k={nodeOf(sc, edge.from).logo} size={20} initials={nodeOf(sc, edge.from).initials} />
                        <span style={{ color: C.ink3 }}>→</span>
                        <Glyph k={nodeOf(sc, edge.to).logo} size={20} initials={nodeOf(sc, edge.to).initials} />
                        <span style={{ fontWeight: 600, whiteSpace: "nowrap" }}>
                          {shortName(edge.from)} → {shortName(edge.to)}
                        </span>
                        <span style={{ color: C.ink2 }}>{fill(edge.caption)}</span>
                      </div>
                    ))}
                </div>
              ) : (
                <div style={{ fontSize: 13, color: C.ink3 }}>No handoffs yet.</div>
              )
            ) : null}
            {workTab === "timeline" ? <Timeline /> : null}
            <div style={{ marginTop: 10, fontSize: 11.5, color: C.ink3 }}>Acts as {sc.actor.split(" · ")[0]} via Okta SSO · policy checks use versioned rules, not AI judgment.</div>
          </div>
        </div>
      </div>
      {drawer && started && workOpen ? (
        <div style={{ position: "fixed", top: 0, right: 0, bottom: 0, width: 420, maxWidth: "92vw", zIndex: 40, background: "#fff", borderLeft: `1px solid ${C.hair}`, boxShadow: "-12px 0 32px rgba(22,24,29,.08)", overflowY: "auto" }}>
          <div style={{ padding: 22, display: "grid", gap: 14 }}>
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button type="button" onClick={() => setDrawer(false)} aria-label="Close details" style={{ ...btnSmall, padding: "4px 12px" }}>
                Close
              </button>
            </div>
            <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
              <Glyph k={selected.logo} size={48} grey={selected.locked} initials={selected.initials} />
              <span style={{ flex: 1 }}>
                <span style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                  <b style={{ fontSize: 16 }}>{selected.name}</b>
                  {selected.kind === "agent" ? <AgentBadge /> : null}
                </span>
                <span style={{ display: "block", fontSize: 12.5, color: C.ink2 }}>
                  {selected.kind === "agent" ? (selected.team ? `Owned by ${selected.team} · built by ${selected.builtBy}` : `Built by ${selected.builtBy}`) : selected.role} · {selectedState === "needs" ? (selected.kind === "you" ? "Needs you" : `Needs ${selected.name.split(" ")[0]}`) : STATE_TEXT[selectedState]}
                  {libraryAgent ? <span style={{ display: "block" }}>Agent library · {libraryAgent.builder} · {libraryAgent.version} · {libraryAgent.org}</span> : null}
                </span>
              </span>
            </div>
            <div style={{ fontSize: 14 }}>{detail.summary}</div>
            {selected.kind === "agent" && detail.decided && detail.handed ? (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 12 }}>
                <div style={{ background: C.greenTint, borderRadius: 14, padding: 14 }}>
                  <div style={{ ...eyebrow, color: C.greenDeep }}>Decided on its own</div>
                  {detail.decided.map((item) => (
                    <div key={item} style={{ fontSize: 13, marginTop: 6 }}>{item}</div>
                  ))}
                </div>
                <div style={{ background: C.amberTint, borderRadius: 14, padding: 14 }}>
                  <div style={{ ...eyebrow, color: C.amberDeep }}>Handed to a human</div>
                  {detail.handed.map((item) => (
                    <div key={item} style={{ fontSize: 13, marginTop: 6 }}>{item}</div>
                  ))}
                </div>
              </div>
            ) : null}
            {active ? (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))", gap: 14 }}>
                {list("What it did", detail.did)}
                {list("What it read", detail.read)}
                {list("What it changed", detail.changed)}
              </div>
            ) : (
              <div style={{ fontSize: 13, color: C.ink3 }}>{selected.locked ? "Not connected for this person. Nothing was read or changed." : "Hasn’t started yet."}</div>
            )}
            {share && finished ? (
              <div style={{ display: "flex", gap: 16, flexWrap: "wrap", fontSize: 13, background: C.hair2, borderRadius: 12, padding: "9px 12px" }}>
                <b>This tool’s share</b>
                <span>
                  {share.sec.toFixed(1)}s · {share.pct}% of time
                </span>
                <span>${share.cost.toFixed(2)}</span>
              </div>
            ) : null}
            <div>
              <button type="button" style={{ ...btnSmall, marginBottom: 10 }} onClick={() => setShowPerm(!showPerm)}>
                {showPerm ? "Hide permissions" : "Show permissions"}
              </button>
              {showPerm ? (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(140px,1fr))", gap: 12 }}>
                  <div>
                    <div style={{ ...eyebrow, color: C.greenDeep }}>Can do</div>
                    {can.map((item) => (
                      <div key={item} style={{ fontSize: 13, marginTop: 5 }}>{item}</div>
                    ))}
                  </div>
                  <div>
                    <div style={{ ...eyebrow, color: C.amberDeep }}>Needs approval</div>
                    {ask.map((item) => (
                      <div key={item} style={{ fontSize: 13, marginTop: 5 }}>{item}</div>
                    ))}
                  </div>
                  <div>
                    <div style={eyebrow}>Never</div>
                    {never.map((item) => (
                      <div key={item} style={{ fontSize: 13, marginTop: 5, display: "flex", gap: 6 }}>
                        <LockIcon size={12} />
                        {item}
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}

function Timeline() {
  const iaas = useIaas();
  const { sc, runs, scId, started, finished, prog, setSel, setDrawer, hoverLane, setHoverLane, onScrub, togglePlay } = iaas;
  const rs = runs[scId];
  const laneH = 44;
  const labW = 186;
  return (
    <div style={{ marginTop: 4 }}>
      <div style={{ position: "relative", border: `1px solid ${C.hair}`, borderRadius: 18, overflow: "hidden", background: "#fff" }}>
        {sc.lanes.map((lane, index) => {
          const node = nodeOf(sc, lane);
          const hold = sc.holds[lane];
          const ends = sc.steps.filter((step) => step.tool === lane).map((step) => step.end);
          const from = hold ? (hold.from !== undefined ? hold.from : ends.reduce((max, value) => Math.max(max, value), 0)) : 0;
          const on = Boolean(hold) && !(hold?.gate && rs.dec[hold.gate] === "decline") && !(hold?.gate && !rs.dec[hold.gate]);
          return (
            <div key={lane} onMouseEnter={() => setHoverLane(lane)} onMouseLeave={() => setHoverLane("")} style={{ display: "flex", height: laneH, borderTop: index ? `1px solid ${C.hair}` : "none", background: hoverLane === lane ? C.hair2 : "#fff" }}>
              <button type="button" onClick={() => { setSel(lane); setDrawer(true); }} style={{ all: "unset", cursor: "pointer", width: labW, display: "flex", gap: 8, alignItems: "center", padding: "0 12px", boxSizing: "border-box", flex: "none" }}>
                <Glyph k={node.logo} size={26} initials={node.initials} />
                <span style={{ fontSize: 12.5, fontWeight: 600, whiteSpace: "nowrap" }}>{node.name}</span>
              </button>
              <div style={{ position: "relative", flex: 1 }}>
                {sc.steps
                  .filter((step) => step.tool === lane && !(step.gate && !rs.dec[step.gate]))
                  .map((step) => {
                    const status = stepStatus(sc, step, rs.t, rs.dec);
                    const deny = Boolean(step.deny) && status === "done";
                    const background = deny ? C.hair2 : status === "done" ? C.blueTint : status === "active" ? C.blue : "transparent";
                    const style: CSSProperties = {
                      position: "absolute",
                      top: 8,
                      height: laneH - 16,
                      left: `${(step.start / sc.T) * 100}%`,
                      width: `${((step.end - step.start) / sc.T) * 100}%`,
                      borderRadius: 9,
                      background,
                      border: `1px ${status === "future" || status === "skipped" ? "dashed" : "solid"} ${deny ? C.lock : status === "active" ? C.blue : status === "done" ? C.blueMid : C.hair}`,
                      color: status === "active" ? "#fff" : C.ink2,
                      fontSize: 10.5,
                      padding: "0 6px",
                      display: "flex",
                      alignItems: "center",
                      overflow: "hidden",
                      whiteSpace: "nowrap",
                    };
                    return (
                      <div key={step.id} className={status === "active" ? "iaas-stripe" : ""} title={`${step.short} · ${step.done}`} style={style}>
                        {deny ? <LockIcon size={10} /> : null}
                        {step.short}
                      </div>
                    );
                  })}
                {on && hold && started && rs.t >= from - 0.0001 ? (
                  <div style={{ position: "absolute", top: 8, height: laneH - 16, left: `${(from / sc.T) * 100}%`, right: 0, borderRadius: 9, border: `1.5px dashed ${C.blue}`, background: C.blueTint, color: C.blueDeep, fontSize: 10.5, padding: "0 6px", display: "flex", alignItems: "center", overflow: "hidden" }}>
                    {hold.label}
                  </div>
                ) : null}
              </div>
            </div>
          );
        })}
        {started ? <div style={{ position: "absolute", top: 0, bottom: 0, left: `calc(${labW}px + (100% - ${labW}px) * ${prog})`, width: 2, background: C.blue, opacity: 0.55, pointerEvents: "none" }} /> : null}
      </div>
      {finished ? (
        <div style={{ display: "flex", gap: 12, alignItems: "center", marginTop: 12, flexWrap: "wrap" }}>
          <button type="button" style={btnSmall} onClick={togglePlay}>
            Watch replay
          </button>
          <input type="range" min={0} max={sc.T} step={0.05} value={rs.t} onChange={(event) => onScrub(Number.parseFloat(event.target.value))} aria-label="Scrub the run" style={{ flex: 1, minWidth: 160, accentColor: C.blue }} />
        </div>
      ) : null}
    </div>
  );
}
