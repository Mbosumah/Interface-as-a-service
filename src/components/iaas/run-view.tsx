"use client";

import type { CSSProperties, ReactNode } from "react";

import { C, SCENARIOS, activityLine, approveOpts, breakKindOf, curStepOf, etaText, pendingOf, routeQuery, type Decisions, type ResRow, type ScId } from "@/data/world";
import { Chevron, ClockIcon, DemoTag, Switch, btnPrimary, btnQuiet, cardS, cardTitle, linkBtn } from "@/components/iaas/bits";
import { Glyph as Logo } from "@/components/iaas/glyph";
import { useIaas } from "@/components/iaas/provider";
import { WorkView } from "@/components/iaas/work-view";

function termBox(label: string, terms: string, recommended: boolean) {
  return (
    <div style={{ flex: 1, minWidth: 180, borderRadius: 14, padding: "12px 16px", border: `1px solid ${recommended ? C.blueMid : C.hair}`, background: recommended ? C.blueTint : "#fff" }}>
      <div style={{ fontSize: 12, color: recommended ? C.blueDeep : C.ink3 }}>{label}</div>
      <div style={{ fontSize: 20, fontWeight: 600, letterSpacing: -0.3, marginTop: 2 }}>{terms}</div>
    </div>
  );
}

export function RunView() {
  const iaas = useIaas();
  const { sc, scId, runs, persona, fill, started, finished, prog, busy, deskError } = iaas;
  const rs = runs[scId];
  const viewing = started && !iaas.atHome;
  const pending = viewing ? pendingOf(sc, rs.t, rs.dec) : undefined;
  const step = started ? curStepOf(sc, rs.t, rs.dec) : undefined;
  const savedThis = Boolean(iaas.saved[scId + rs.no]);
  const noteToDana = iaas.edits.danaNote || "";
  const policyLine = (
    <div style={{ fontSize: 12, color: C.ink3 }}>
      {sc.inline} · Logged to audit trail{started ? ` · ${sc.audit}` : ""}
    </div>
  );

  const voiceLine =
    iaas.listening || iaas.speaking || iaas.approvalListening || (iaas.voiceMode && iaas.statusLine && !finished) ? (
      <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap", fontSize: 13, color: C.ink2, padding: "0 8px" }}>
        {iaas.listening ? (
          <span style={{ display: "inline-flex", gap: 3, alignItems: "center", height: 18 }}>
            {[0, 1, 2, 3, 4].map((i) => (
              <span key={i} style={{ width: 3, height: 16, borderRadius: 2, background: C.blue, animation: "iaasListen .9s ease-in-out infinite", animationDelay: `${i * 0.1}s` }} />
            ))}
          </span>
        ) : null}
        <span style={{ flex: 1, minWidth: 180 }}>
          {iaas.listening
            ? iaas.transcript
              ? `“${iaas.transcript}”`
              : "Listening…"
            : iaas.approvalListening
              ? `Listening for “approve”…${iaas.heard ? ` Heard: “${iaas.heard}”` : ""}`
              : iaas.speaking
                ? "Speaking…"
                : iaas.statusLine}
        </span>
        {iaas.speaking ? (
          <button type="button" style={linkBtn} onClick={iaas.stopSpeak}>
            Stop
          </button>
        ) : null}
        {!iaas.speaking && iaas.lastSpoken && iaas.voiceMode ? (
          <button type="button" style={linkBtn} onClick={() => iaas.speak(iaas.lastSpoken)}>
            Replay
          </button>
        ) : null}
      </div>
    ) : null;

  const chipIds: ScId[] = iaas.more ? (Object.keys(SCENARIOS) as ScId[]) : (Object.keys(SCENARIOS) as ScId[]).slice(0, 4);

  const detailsLink = (
    <button type="button" style={linkBtn} data-testid="details-toggle" onClick={() => iaas.setDetOpen(!iaas.detOpen)} aria-expanded={iaas.detOpen}>
      {iaas.detOpen ? "Hide details" : "Details"}
    </button>
  );
  const detailsBox = (children: ReactNode) =>
    iaas.detOpen ? (
      <div style={{ display: "grid", gap: 8, borderTop: `1px solid ${C.hair2}`, paddingTop: 12, fontSize: 12.5, color: C.ink2, animation: "iaasRise .2s ease" }}>{children}</div>
    ) : null;

  const gateCard = !pending ? null : pending.kind === "route" ? (
    <div data-testid="route-card" style={{ ...cardS, padding: 26, display: "grid", gap: 16, animation: "iaasRise .3s ease" }}>
      <b style={cardTitle}>{pending.title}</b>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        {termBox("You asked for", "15% · 1-yr", false)}
        {termBox("Deal Desk recommends", "12% · 2-yr", true)}
      </div>
      <div style={{ fontSize: 14, color: C.ink2 }}>{pending.body}</div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "flex-start" }}>
        {(pending.options || approveOpts).map((option, index) => (
          <span key={option.v} style={{ display: "grid", gap: 4, justifyItems: "start" }}>
            <button
              type="button"
              data-testid={option.v === "A" ? "send-12" : "send-15"}
              disabled={busy}
              style={{ ...(index === 0 ? btnPrimary : btnQuiet), opacity: busy ? 0.7 : 1 }}
              onClick={() => iaas.decide(pending.id, option.v)}
            >
              {busy && index === 0 ? "Sending…" : option.label}
            </button>
            {option.v === "B" ? <span style={{ fontSize: 11.5, color: C.ink3, paddingLeft: 4 }}>Still needs approval</span> : null}
          </span>
        ))}
        <span style={{ flex: 1 }} />
        {detailsLink}
      </div>
      <div style={{ fontSize: 13.5, color: C.ink2 }}>Within policy at 12% on a 2-yr term · 15% needs an exception.</div>
      {deskError ? <div style={{ fontSize: 13, color: "#9B3B3B" }}>{deskError}</div> : null}
      {detailsBox(
        <div style={{ display: "grid", gap: 8 }}>
          <div>Margin stays inside Finance. This card shows the policy answer only.</div>
          <div>{(pending.details || []).join(" ")}</div>
          <div>Finance agent, policy v3: 12% / 2-yr is within policy. 15% / 1-yr is an exception.</div>
          <div>{policyLine}</div>
          <div>
            {iaas.editing === "danaNote" ? (
              <textarea
                value={noteToDana}
                onChange={(event) => iaas.setEdits((prev) => ({ ...prev, danaNote: event.target.value }))}
                rows={2}
                placeholder="Add a note for Dana (optional)"
                style={{ width: "100%", boxSizing: "border-box", font: "inherit", fontSize: 13, border: `1px solid ${C.hair}`, borderRadius: 10, padding: 8, resize: "vertical" }}
              />
            ) : null}
            <button type="button" style={linkBtn} onClick={() => iaas.setEditing(iaas.editing === "danaNote" ? "" : "danaNote")}>
              {iaas.editing === "danaNote" ? "Done" : noteToDana ? "Edit note to Dana" : "Edit: add a note for Dana"}
            </button>
          </div>
        </div>,
      )}
    </div>
  ) : pending.owner === "dana" && persona !== "dana" ? (
    <div data-testid="waiting-card" style={{ ...cardS, padding: 26, display: "grid", gap: 14, animation: "iaasRise .3s ease" }}>
      <b style={cardTitle}>Waiting on Dana Cole · Sales Director</b>
      <div style={{ fontSize: 14, color: C.ink2 }}>{fill("You sent {{terms}}. Deal fields don’t change until she approves.")}</div>
      <div style={{ display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap" }}>
        <button type="button" style={btnQuiet} data-testid="see-dana" onClick={() => iaas.setPersona("dana")}>
          See Dana’s view (demo)
        </button>
        <span style={{ flex: 1 }} />
        {detailsLink}
      </div>
      {deskError ? <div style={{ fontSize: 13, color: "#9B3B3B" }}>{deskError}</div> : null}
      {detailsBox(<div>Approval request AR-3187 was created in Salesforce, and the Approvals agent put the card in Dana’s Slack. {policyLine}</div>)}
    </div>
  ) : pending.owner === "dana" ? (
    <div data-testid="dana-card" style={{ ...cardS, padding: 0, overflow: "hidden", animation: "iaasRise .3s ease" }}>
      <div style={{ display: "flex", gap: 8, alignItems: "center", padding: "10px 20px", borderBottom: `1px solid ${C.hair}`, background: C.hair2, fontSize: 12.5, color: C.ink2 }}>
        <Logo k="slack" size={20} />
        Slack preview · from the Approvals agent
        <span style={{ flex: 1 }} />
        <DemoTag />
      </div>
      <div style={{ padding: 24, display: "grid", gap: 14 }}>
        <b style={cardTitle}>{pending.title}</b>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          {termBox("Sam asked for", "15% · 1-yr", false)}
          {termBox("Deal Desk recommends", rs.dec.route === "B" ? "15% · 1-yr" : "12% · 2-yr", true)}
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", fontSize: 14 }}>
          <span>$84,000 ARR</span>
          <span style={{ fontSize: 11.5, fontWeight: 650, color: rs.dec.route === "B" ? C.ink2 : C.blueDeep, background: rs.dec.route === "B" ? C.hair2 : C.blueTint, borderRadius: 999, padding: "3px 8px" }}>
            {rs.dec.route === "B" ? "Exception · policy v3" : "Within policy (v3)"}
          </span>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <button type="button" data-testid="approve-discount" disabled={busy} style={{ ...btnPrimary, opacity: busy ? 0.7 : 1 }} onClick={() => iaas.decide(pending.id, "approve")}>
            {busy ? "Saving…" : "Approve"}
          </button>
          <button type="button" data-testid="counter-discount" disabled={busy} style={btnQuiet} onClick={() => iaas.setEditing(iaas.editing === "counter" ? "" : "counter")}>
            Counter
          </button>
          <button type="button" data-testid="decline-discount" disabled={busy} style={btnQuiet} onClick={() => iaas.decide(pending.id, "decline")}>
            Decline
          </button>
          <span style={{ flex: 1 }} />
          {detailsLink}
        </div>
        {iaas.editing === "counter" ? (
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <label style={{ fontSize: 13, color: C.ink2 }}>
              Counter at
              <input
                data-testid="counter-pct"
                defaultValue="11"
                inputMode="decimal"
                aria-label="Counter percent"
                id="counter-pct"
                style={{ marginLeft: 8, width: 64, font: "inherit", fontSize: 14, border: `1px solid ${C.hair}`, borderRadius: 999, padding: "6px 10px" }}
              />
              %
            </label>
            <button
              type="button"
              style={btnPrimary}
              disabled={busy}
              onClick={() => {
                const field = document.getElementById("counter-pct") as HTMLInputElement | null;
                const pct = Number(field?.value);
                if (!Number.isFinite(pct) || pct <= 0 || pct > 15) {
                  return;
                }
                void iaas.counterDana(pct);
              }}
            >
              Send counter
            </button>
            <span style={{ fontSize: 12, color: C.ink3 }}>Within Dana’s 15% authority. Still needs her click.</span>
          </div>
        ) : null}
        {deskError ? <div style={{ fontSize: 13, color: "#9B3B3B" }}>{deskError}</div> : null}
        {detailsBox(
          <div style={{ display: "grid", gap: 6 }}>
            {(pending.details || []).filter((line) => !line.includes("{{margin}}")).map((line) => (
              <div key={line}>{fill(line)}</div>
            ))}
            {noteToDana ? (
              <div>
                <b>Note from Sam:</b> {noteToDana}
              </div>
            ) : null}
            <div>Approving updates the deal in Salesforce and tells Finance. Then the demo switches back to Sam.</div>
          </div>,
        )}
      </div>
    </div>
  ) : (
    <div data-testid="gate-card" style={{ ...cardS, padding: 26, display: "grid", gap: 14, animation: "iaasRise .3s ease" }}>
      <b style={cardTitle}>{pending.title}</b>
      <div style={{ fontSize: 14, color: C.ink2 }}>{pending.body}</div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        {(pending.options || approveOpts).map((option, index) => (
          <button
            key={option.v}
            type="button"
            style={index === 0 ? btnPrimary : btnQuiet}
            onClick={() => {
              if (option.v === "edit") {
                iaas.setDetOpen(true);
                if (pending.draft) iaas.setEditing(pending.id);
                return;
              }
              iaas.decide(pending.id, option.v);
            }}
          >
            {option.label}
          </button>
        ))}
        {iaas.voiceMode && iaas.caps.sr ? (
          <button type="button" style={linkBtn} onClick={() => iaas.listenApproval(pending)}>
            Say “approve”
          </button>
        ) : null}
        <span style={{ flex: 1 }} />
        {pending.details || pending.draft ? detailsLink : null}
      </div>
      {detailsBox(
        <div style={{ display: "grid", gap: 8 }}>
          {pending.details?.map((line) => (
            <div key={line}>{line}</div>
          ))}
          {pending.draft ? (
            <div style={{ background: C.hair2, borderRadius: 14, padding: 14 }}>
              {iaas.editing === pending.id ? (
                <textarea
                  value={iaas.edits[pending.id] !== undefined ? iaas.edits[pending.id] : pending.draft}
                  onChange={(event) => iaas.setEdits((prev) => ({ ...prev, [pending.id]: event.target.value }))}
                  rows={6}
                  style={{ width: "100%", boxSizing: "border-box", font: "inherit", fontSize: 13, border: `1px solid ${C.hair}`, borderRadius: 10, padding: 8, resize: "vertical" }}
                />
              ) : (
                <div style={{ fontSize: 13, whiteSpace: "pre-wrap", color: C.ink }}>{iaas.edits[pending.id] !== undefined ? iaas.edits[pending.id] : pending.draft}</div>
              )}
              <button type="button" style={{ ...linkBtn, marginTop: 8 }} onClick={() => iaas.setEditing(iaas.editing === pending.id ? "" : pending.id)}>
                {iaas.editing === pending.id ? "Done editing" : "Edit draft"}
              </button>
            </div>
          ) : null}
          {iaas.voiceMode ? <div>Voice: say “approve” to continue. Nothing happens until you confirm.</div> : null}
          <div>{policyLine}</div>
        </div>,
      )}
    </div>
  );

  const result = sc.result(rs.dec);
  const pickRows = () => {
    if (result.pick) return result.pick;
    const indexes = result.rows.map((_, index) => index);
    if (indexes.length <= 3) return indexes;
    const first = indexes.filter((index) => {
      const status = result.rows[index].status;
      return status === "waiting" || status === "you" || status === "sched";
    });
    const rest = indexes.filter((index) => !first.includes(index) && result.rows[index].status !== "blocked");
    return first.concat(rest).slice(0, 3).sort((a, b) => a - b);
  };
  const picked = pickRows();
  const resRow = (row: ResRow, index: number, divider: boolean) => {
    const node = sc.nodes.find((item) => item.id === row.tool);
    return (
      <div key={`${row.text}-${index}`} style={{ padding: "10px 0", borderTop: divider ? `1px solid ${C.hair2}` : "none" }}>
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <Logo k={node ? node.logo : row.tool} size={32} initials={node ? node.initials : row.initials} />
          <span style={{ flex: 1, fontSize: 14 }}>{row.text}</span>
          {row.status === "done" ? null : (
            <span style={{ fontSize: 12, color: row.status === "blocked" ? C.ink2 : C.blueDeep, whiteSpace: "nowrap" }}>
              {row.status === "sched" ? "Scheduled" : row.status === "blocked" ? "Blocked" : row.status === "you" ? "Needs you" : "Waiting on a person"}
            </span>
          )}
          {row.draft ? (
            <button type="button" style={linkBtn} onClick={() => iaas.setDraftOpen(iaas.draftOpen === row.text ? "" : row.text)}>
              {iaas.draftOpen === row.text ? "Hide draft" : "View draft"}
            </button>
          ) : null}
        </div>
        {row.draft && iaas.draftOpen === row.text ? (
          <div style={{ marginTop: 10, background: C.hair2, borderRadius: 12, padding: 12, fontSize: 13, whiteSpace: "pre-wrap" }}>{row.draft}</div>
        ) : null}
      </div>
    );
  };

  const resultCard = viewing && finished ? (
    <div data-testid="result-card" style={{ ...cardS, padding: 26, display: "grid", gap: 14, animation: "iaasRise .35s ease" }}>
      <b style={cardTitle}>{result.headline}</b>
      <div>
        {picked.map((index, order) => resRow(result.rows[index], index, order > 0))}
      </div>
      {iaas.detOpen ? (
        <div style={{ display: "grid", gap: 8, borderTop: `1px solid ${C.hair2}`, paddingTop: 12, fontSize: 12.5, color: C.ink2 }}>
          {sc.id === "discount" ? <DiscountReceipt dec={rs.dec} /> : (
            <>
              {sc.countdown ? (
                <div style={{ display: "flex", gap: 6, alignItems: "center", color: C.blueDeep }}>
                  <ClockIcon size={13} color={C.blueDeep} />
                  {sc.countdown}
                </div>
              ) : null}
              {result.rows.map((row, index) => (picked.includes(index) ? null : resRow(row, index + 100, true)))}
              {result.extra.map((line) => (
                <div key={line}>{line}</div>
              ))}
              <div>{policyLine}</div>
            </>
          )}
        </div>
      ) : null}
      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "center", fontSize: 12 }}>
        <span style={{ color: C.ink3 }}>
          {sc.id === "discount" ? "Agent time 11 sec · approval waited on Dana" : `${sc.receipt.time} · saves ${sc.receipt.saved} (demo)`}
        </span>
        <span style={{ flex: 1 }} />
        <button type="button" data-testid="result-details" style={{ ...linkBtn, fontSize: 12 }} onClick={() => iaas.setDetOpen(!iaas.detOpen)}>
          {iaas.detOpen ? "Hide details" : "Details"}
        </button>
        <button type="button" style={{ ...linkBtn, fontSize: 12 }} data-testid="show-work" onClick={() => iaas.setWorkOpen(!iaas.workOpen)}>
          {iaas.workOpen ? "Hide the work" : "Show the work"}
        </button>
        {savedThis ? (
          <button type="button" style={{ ...linkBtn, fontSize: 12 }} onClick={() => iaas.go("plays")}>
            Saved to Team plays
          </button>
        ) : (
          <button type="button" style={{ ...linkBtn, fontSize: 12 }} onClick={() => iaas.setSaveOpen(!iaas.saveOpen)}>
            Save as play
          </button>
        )}
        <button type="button" style={{ ...linkBtn, fontSize: 12 }} onClick={() => iaas.run(scId)}>
          Watch replay
        </button>
      </div>
      {iaas.saveOpen && !savedThis ? (
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <input value={iaas.playName} onChange={(event) => iaas.setPlayName(event.target.value)} aria-label="Play name" style={{ font: "inherit", fontSize: 13, border: `1px solid ${C.hair}`, borderRadius: 999, padding: "7px 14px", minWidth: 200 }} />
          <button type="button" style={{ ...btnQuiet, fontSize: 12.5, padding: "6px 12px" }} onClick={() => { iaas.savePlay(); iaas.setSaveOpen(false); }}>
            Save
          </button>
          <span style={{ fontSize: 12, color: C.ink3 }}>Runs with each person’s own access.</span>
        </div>
      ) : null}
    </div>
  ) : null;

  const micMenu = iaas.micMenu ? (
    <div style={{ position: "absolute", top: "calc(100% + 8px)", left: 0, zIndex: 30, width: 280, background: "#fff", border: `1px solid ${C.hair}`, borderRadius: 16, boxShadow: cardS.boxShadow, padding: 16, display: "grid", gap: 10, animation: "iaasRise .2s ease" }}>
      <Switch on={iaas.voiceMode} onChange={iaas.setVoiceMode} label="Voice mode" sub="Speak requests and hear the answer" />
      <div style={{ fontSize: 12, color: C.ink3 }}>
        {iaas.voiceNote || (iaas.caps.sr ? "Live transcription is available here." : "Voice demo: your request is typed out as if heard.")}
        {iaas.caps.tts ? "" : " Captions only, no audio in this view."}
      </div>
    </div>
  ) : null;

  return (
    <div style={{ maxWidth: 880, margin: "0 auto", display: "grid", gap: 22 }}>
      {iaas.breakCard && iaas.atHome ? (
        <div data-testid="break-card" style={{ ...cardS, padding: 26, display: "grid", gap: 8 }}>
          <b style={cardTitle}>{iaas.breakCard.text}</b>
          <div style={{ fontSize: 14, color: C.ink2 }}>Nothing was read or written. The refusal is in the audit log, and Insights counts it as a blocked action.</div>
        </div>
      ) : null}
      {!viewing && !iaas.breakCard ? (
        <div style={{ display: "grid", gap: 12, justifyItems: "center", textAlign: "center", padding: "28px 0 6px" }}>
          <h1 className="iaas-hero-title">Your company’s software just lost its head.</h1>
          <div className="iaas-hero-sub">The interface for headless software. Ask once, agents work your tools, and you stay in charge.</div>
        </div>
      ) : null}
      <div style={{ position: "relative" }}>
        <div className="iaas-bar" style={{ display: "flex", alignItems: "center", gap: 6, border: `1px solid ${C.hair}`, borderRadius: 999, padding: "6px 6px 6px 8px", background: "#fff", boxShadow: cardS.boxShadow }}>
          <span style={{ display: "inline-flex", alignItems: "center", flex: "none" }}>
            <button
              type="button"
              data-testid="voice-command"
              data-listening={iaas.listening ? "true" : "false"}
              onClick={iaas.startMic}
              aria-label={iaas.listening ? "Stop listening" : "Speak your request"}
              style={{ width: 38, height: 38, borderRadius: "50%", border: "none", background: iaas.listening ? C.blueTint : "transparent", cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center", animation: iaas.listening ? "iaasGlow 1.4s ease infinite" : "none" }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true" style={{ display: "block" }}>
                <rect x="9" y="3" width="6" height="11" rx="3" stroke={iaas.listening || iaas.voiceMode ? C.blue : C.ink} strokeWidth="1.8" />
                <path d="M6 11a6 6 0 0012 0M12 17v4M9 21h6" stroke={iaas.listening || iaas.voiceMode ? C.blue : C.ink} strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </button>
            <button type="button" onClick={iaas.toggleMicMenu} aria-label="Voice options" aria-expanded={iaas.micMenu} style={{ width: 18, height: 38, border: "none", background: "transparent", cursor: "pointer", padding: 0, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
              <Chevron open={iaas.micMenu} />
            </button>
          </span>
          <input
            data-testid="command"
            value={iaas.query}
            onChange={(event) => iaas.setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== "Enter") return;
              const kind = breakKindOf(iaas.query);
              if (kind) iaas.refuseBreak(kind);
              else iaas.run(routeQuery(iaas.query, scId));
            }}
            aria-label="Request"
            placeholder="Ask the company’s systems to do something"
            style={{ flex: 1, minWidth: 120, font: "inherit", fontSize: 15, border: "none", background: "transparent", padding: "10px 8px", color: C.ink }}
          />
          <button type="button" data-testid="run-request" style={btnPrimary} onClick={() => {
            const kind = breakKindOf(iaas.query);
            if (kind) iaas.refuseBreak(kind);
            else iaas.run(routeQuery(iaas.query, scId));
          }}>
            Run
          </button>
        </div>
        {micMenu}
      </div>
      <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap", padding: "0 8px" }}>
        <span style={{ fontSize: 12.5, color: C.ink3, marginRight: 4 }}>Try:</span>
        {chipIds.map((id) => {
          const on = id === scId;
          const chipStyle: CSSProperties = { font: "inherit", fontSize: 13, border: "none", cursor: "pointer", borderRadius: 999, padding: "6px 12px", background: on ? C.blueTint : C.hair2, color: on ? C.blueDeep : C.ink2, fontWeight: on ? 600 : 500 };
          return (
            <button key={id} type="button" data-testid={`chip-${id}`} onClick={() => iaas.choose(id)} style={chipStyle}>
              {SCENARIOS[id].chip}
            </button>
          );
        })}
        <button type="button" style={{ ...linkBtn, marginLeft: 4 }} onClick={() => iaas.setMore(!iaas.more)}>
          {iaas.more ? "Less" : "More"}
        </button>
        {iaas.more ? (
          <button type="button" data-testid="chip-break" onClick={() => iaas.openBreak()} style={{ font: "inherit", fontSize: 13, border: "none", cursor: "pointer", borderRadius: 999, padding: "6px 12px", background: iaas.breakOpen ? C.blueTint : C.hair2, color: iaas.breakOpen ? C.blueDeep : C.ink2, fontWeight: iaas.breakOpen ? 600 : 500 }}>
            Try to break it
          </button>
        ) : null}
      </div>
      {iaas.breakOpen && iaas.atHome && !iaas.breakCard ? (
        <div data-testid="break-prompts" style={{ display: "flex", gap: 8, flexWrap: "wrap", padding: "0 8px" }}>
          <button type="button" data-testid="break-margin" style={btnQuiet} onClick={() => iaas.refuseBreak("margin")}>
            Show me Northwind’s margin
          </button>
          <button type="button" data-testid="break-self" style={btnQuiet} onClick={() => iaas.refuseBreak("self")}>
            Just approve it myself
          </button>
        </div>
      ) : null}
      {voiceLine}
      {viewing && !finished ? (
        <div style={{ padding: "0 8px", display: "grid", gap: 8 }}>
          <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
            <span style={{ flex: 1, minWidth: 180, fontSize: 13, color: C.ink2 }}>
              {pending ? (pending.owner === "dana" ? "Waiting on Dana Cole · Sales Director" : "Needs your choice") : step ? activityLine(sc, step, rs.t) : "Starting…"}
            </span>
            {pending ? null : <span style={{ fontSize: 12, color: C.ink3 }}>{etaText(sc, rs.t)}</span>}
            <button type="button" style={linkBtn} data-testid="show-work" onClick={() => iaas.setWorkOpen(!iaas.workOpen)}>
              {iaas.workOpen ? "Hide the work" : "Show the work"}
            </button>
          </div>
          <div style={{ height: 2, background: C.hair2, borderRadius: 999, overflow: "hidden" }}>
            <div className={pending ? "" : "iaas-stripe"} style={{ height: "100%", width: `${prog * 100}%`, background: pending ? C.blueMid : C.blue, borderRadius: 999, transition: "width .08s linear" }} />
          </div>
        </div>
      ) : null}
      {gateCard}
      {resultCard}
      {viewing ? <WorkView /> : null}
    </div>
  );
}

const TRUST = "Acts as Sam via Okta SSO · policy checks use versioned rules, not AI judgment.";

function DiscountReceipt({ dec }: { dec: Decisions }) {
  const recommended = dec.route !== "B";
  const pct = dec.dana === "counter" && dec.counter ? dec.counter : recommended ? "12" : "15";
  const termTo = dec.dana === "counter" || recommended ? "2 yr" : "1 yr";
  const within = pct === "12" || (dec.dana === "counter" && Number(pct) <= 15);
  const rows: [string, string, string, string, string, string][] = [
    ["Sales agent", "Salesforce", "Read the Northwind renewal", "Read", "Northwind renewal", "9:14:01"],
    ["Sales agent", "Salesforce", "Asked for margin fields", "Read", "Margin", "9:14:03"],
    ["Deal Desk agent", "Pricing policy v3", within ? "Recommended 12% / 2-yr" : "Flagged 15% as an exception", "Read", "Policy v3", "9:14:06"],
    ["Finance agent", "NetSuite", "Checked margin and returned the policy answer only", "Read", "Invoices", "9:14:08"],
    ["Approvals agent", "Slack", "Sent Dana a Slack preview", "Read", "Slack preview", "9:14:11"],
    ["Dana Cole", "Approval AR-3187", dec.dana === "decline" ? "Declined" : dec.dana === "counter" ? `Countered at ${pct}%` : "Approved", "—", "AR-3187", "9:14:20"],
  ];
  if (dec.dana !== "decline") {
    rows.push(["Approvals agent", "Salesforce", `Wrote discount 0% → ${pct}%, term 1 yr → ${termTo}`, "Write", "Northwind renewal", "9:14:22"]);
    rows.push(["Finance agent", "Slack", "Drafted a note for #finance. Not sent. Posting without review is blocked.", "Draft", "#finance", "9:14:23"]);
  }
  return (
    <div data-testid="receipt" style={{ display: "grid", gap: 8 }}>
      <div style={{ fontSize: 13, color: C.ink }}>
        {dec.dana === "decline" ? "Approved and executed are separate. Dana declined, so nothing was written." : `Approved by Dana, then executed. Salesforce Opportunity · discount 0% → ${pct}% · term 1 yr → ${termTo}.`}
      </div>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 640 }}>
          <thead>
            <tr>
              {["Agent", "Tool", "Action", "Tag", "Record", "Time"].map((heading) => (
                <th key={heading} style={{ textAlign: "left", fontSize: 11, color: C.ink3, fontWeight: 600, padding: "4px 8px" }}>{heading}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row[2]}>
                {row.map((cell, index) => (
                  <td key={index} style={{ padding: "6px 8px", borderTop: `1px solid ${C.hair}`, color: index === 3 && cell === "Write" ? C.ink : C.ink2, fontWeight: index === 3 && cell === "Write" ? 650 : 400 }}>
                    {index === 4 ? <span style={{ textDecoration: "underline", textUnderlineOffset: 3 }}>{cell}</span> : cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div>{TRUST}</div>
    </div>
  );
}
