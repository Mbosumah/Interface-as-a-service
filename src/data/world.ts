/* Scenario model ported from the approved IaaS mockup.
   Visual copy, flows, and timings live here. UI components import this module. */

export type NodeState = "idle" | "queued" | "working" | "needs" | "held" | "sched" | "notified" | "done" | "standby" | "locked" | "skipped";
export type Tone = "ok" | "ask" | "lock" | "plain";
export type ScId = "discount" | "onboarding" | "offboarding" | "marketing" | "project" | "prep" | "pto";
export type Access = "ok" | "ask" | "locked";
export type Decisions = Record<string, string>;
export type Persona = "sam" | "dana" | "admin" | "jordan" | "maya" | "theo";
export type View = "run" | "plays" | "agents" | "admin" | "setup" | "access" | "inbox";

export const C = {
  ink: "#16181D", ink2: "#585E6E", ink3: "#8F95A3", hair: "#E7E9F0", hair2: "#F3F5FA",
  blue: "#4B6BFB", blueDeep: "#2F49D1", blueTint: "#EEF2FF", blueMid: "#C9D5FF",
  amber: "#4B6BFB", amberDeep: "#2F49D1", amberTint: "#EEF2FF",
  green: "#16181D", greenDeep: "#3A3F4C", greenTint: "#F3F5FA", lock: "#A3A9B6",
};
export const SHADOW = "0 1px 2px rgba(22,24,29,0.03), 0 8px 24px rgba(22,24,29,0.04)";
export const VBH = 480;

export const LOGOS: Record<string, string> = {
  calendar: "Google Calendar", gmail: "Gmail", docs: "Google Docs", slack: "Slack", salesforce: "Salesforce",
  workday: "Workday", netsuite: "NetSuite", docusign: "DocuSign", okta: "Okta", servicenow: "ServiceNow",
  jira: "Jira", hubspot: "HubSpot", linkedin: "LinkedIn", asana: "Asana", google: "Google Workspace", microsoft: "Microsoft",
};

/* ---------- scenario model ---------- */
export interface NodeDef {
  id: string; name: string; role: string; x: number; y: number; logo: string;
  kind: "tool" | "agent" | "person" | "you"; builtBy?: string; team?: string; locked: boolean; tag: string; tagTone: Tone; initials?: string;
}
export interface StepDef {
  id: number; tool: string; from: string; start: number; end: number; short: string; act: string; done: string; say: string; n?: number; gate?: string; deny?: boolean;
}
export interface EdgeDef { id: string; from: string; to: string; w0: number; w1: number; bend: number; caption: string; gate?: string }
export interface GateOpt { v: string; label: string }
export interface GateDef {
  id: string; at: number; tool: string; kind: "approve" | "dates" | "route" | "signoff"; owner?: "you" | "dana"; title: string; body: string; say: string; bubble: string; waitText: string;
  details?: string[]; draft?: string; options?: GateOpt[];
}
export interface Hold { label: string; bubble: string; kind: "person" | "sched" | "notify" | "you"; from?: number; gate?: string }
export interface Share { sec: number; pct: number; cost: number; manual: number }
export interface Detail {
  summary: string; did: string[]; read: string[]; changed: string[];
  can?: string[]; ask?: string[]; never?: string[]; decided?: string[]; handed?: string[];
}
export interface ResRow { tool: string; text: string; status: "done" | "waiting" | "you" | "sched" | "blocked"; draft?: string; initials?: string }
export interface ResultDef { headline: string; rows: ResRow[]; extra: string[]; pick?: number[] }
export interface Scenario {
  id: ScId; chip: string; role: string; actor: string; query: string; T: number; etaPer: number; scale: number; defaultSel: string;
  nodes: NodeDef[]; steps: StepDef[]; edges: EdgeDef[]; gates: GateDef[]; lanes: string[]; holds: Record<string, Hold>;
  share: Record<string, Share>; detail: Record<string, Detail>; dyn?: (d: Decisions) => Record<string, Detail>;
  policy: string[]; inline: string; endLabel: string; audit: string; receipt: { time: string; cost: string; saved: string };
  spoken: string; playName: string; banner?: string; countdown?: string; result: (d: Decisions) => ResultDef;
}

export const youN = (name: string, role: string, x: number, y: number): NodeDef => ({ id: "you", name, role, x, y, logo: "person", kind: "you", locked: false, tag: "", tagTone: "plain", initials: name.split(" ").map((p) => p[0]).join("") });
export const toolN = (id: string, name: string, role: string, x: number, y: number, tag: string, tagTone: Tone, logo?: string): NodeDef => ({ id, name, role, x, y, logo: logo || id, kind: "tool", locked: false, tag, tagTone });
export const lockN = (id: string, name: string, x: number, y: number, tag?: string, logo?: string): NodeDef => ({ id, name, role: "Not connected for you", x, y, logo: logo || id, kind: "tool", locked: true, tag: tag || "no access", tagTone: "lock" });
export const personN = (id: string, name: string, role: string, x: number, y: number, tag: string, tagTone: Tone, initials?: string): NodeDef => ({ id, name, role, x, y, logo: "person", kind: "person", locked: false, tag, tagTone, initials: initials || name.split(" ").map((p) => p[0]).join("") });
export const agentN = (id: string, name: string, builtBy: string, role: string, x: number, y: number, tag: string, tagTone: Tone, logo?: string, team?: string): NodeDef => ({ id, name, role, x, y, logo: logo || "agent", kind: "agent", builtBy, team, locked: false, tag, tagTone });
export const st = (id: number, tool: string, from: string, start: number, end: number, short: string, act: string, done: string, say: string, n?: number, gate?: string, deny?: boolean): StepDef => ({ id, tool, from, start, end, short, act, done, say, n, gate, deny });
export const ed = (id: string, from: string, to: string, w0: number, w1: number, bend: number, caption: string, gate?: string): EdgeDef => ({ id, from, to, w0, w1, bend, caption, gate });
export const dt = (summary: string, did: string[], read: string[], changed: string[], o?: Partial<Detail>): Detail => ({ summary, did, read, changed, ...(o || {}) });
export const approveOpts: GateOpt[] = [{ v: "approve", label: "Approve" }, { v: "decline", label: "Decline" }];

export interface Perm { role: string; can: string[]; ask: string[]; never: string[] }
export const TOOLDOC: Record<string, Perm> = {
  salesforce: { role: "Deal records", can: ["Read deals, accounts and contacts you own or share"], ask: ["Create or change deal records", "Submit approval requests"], never: ["Margin and cost fields", "Other reps’ private notes"] },
  netsuite: { role: "Finance system", can: ["Read invoice and billing history for your accounts"], ask: [], never: ["Cost basis and ledger entries", "Change invoices or payments", "Other customers’ data"] },
  slack: { role: "Messaging", can: ["Draft messages for you to review"], ask: ["Post to a channel (you press send)"], never: ["Read DMs", "Post as you without review"] },
  gmail: { role: "Email", can: ["Read threads with people on the call", "Create drafts"], ask: ["Send or schedule email"], never: ["Delete mail", "Read unrelated threads"] },
  calendar: { role: "Scheduling", can: ["Read events and free/busy", "Add holds"], ask: ["Create events with attendees", "Decline or reschedule meetings"], never: ["Private events", "Other people’s full calendars"] },
  docs: { role: "Documents", can: ["Create docs in your Briefs folder"], ask: [], never: ["Edit shared team docs", "Share outside the company"] },
  workday: { role: "HR system", can: ["Read HR records you’re entitled to"], ask: ["File requests in your name"], never: ["Payroll and pay data", "Other people’s PTO", "Approve its own requests"] },
  okta: { role: "Identity", can: ["Create and update identities"], ask: ["Disable or schedule removal of accounts"], never: ["Change admin roles", "Reset other users’ MFA without a ticket"] },
  servicenow: { role: "IT tickets", can: ["Create and update tickets"], ask: ["Order hardware"], never: ["Close security incidents"] },
  jira: { role: "Project tracking", can: ["Read projects, sprints and tickets"], ask: ["Change dates or priority"], never: ["Delete projects"] },
  hubspot: { role: "Marketing automation", can: ["Read segments and campaign metrics", "Draft emails"], ask: ["Schedule or send email"], never: ["Export contact lists", "Delete contacts"] },
  linkedin: { role: "Social", can: ["Draft posts"], ask: ["Publish a post"], never: ["Message members", "Read private messages"] },
  asana: { role: "Work management", can: ["Create tasks in the launch project"], ask: [], never: ["Delete projects"] },
  google: { role: "Workspace admin", can: ["Create accounts", "Read Drive ownership"], ask: ["Transfer files", "Suspend accounts"], never: ["Read file contents"] },
  docusign: { role: "Contracts", can: [], ask: [], never: ["Send agreements", "Read signed contracts", "Change pricing terms"] },
};

/* ---------- time-off windows ---------- */
export interface Win { range: string; short: string; breakLine: string; back: string; autoOn: string; autoOff: string; conflicts: { title: string; when: string; fix: string }[] }
export const WIN_A: Win = {
  range: "Tue Jul 6 – Fri Jul 9", short: "Jul 6–9", breakLine: "9-day break (Sat Jul 3 – Sun Jul 11)", back: "Mon Jul 12",
  autoOn: "Fri Jul 2, 5:00 PM CT", autoOff: "Mon Jul 12, 8:00 AM CT",
  conflicts: [{ title: "Team sync", when: "Tue Jul 6, 10:00 AM CT", fix: "Propose declining" }, { title: "Vendor review", when: "Thu Jul 8, 2:00 PM CT", fix: "Propose moving to Mon Jul 12" }],
};
export const WIN_B: Win = {
  range: "Mon Jul 12 – Thu Jul 15", short: "Jul 12–15", breakLine: "6-day break (Sat Jul 10 – Thu Jul 15)", back: "Fri Jul 16",
  autoOn: "Fri Jul 9, 5:00 PM CT", autoOff: "Fri Jul 16, 8:00 AM CT",
  conflicts: [{ title: "Q3 planning", when: "Tue Jul 13, 1:00 PM CT", fix: "Propose declining" }, { title: "1:1 with Dana", when: "Wed Jul 14, 11:00 AM CT", fix: "Propose moving to Fri Jul 16" }],
};
export const winOf = (d: Decisions): Win => (d.dates === "B" ? WIN_B : WIN_A);
export const FLAG_TEXT = "July 4 falls on a Sunday, so Monday the 5th is already a company holiday. Taking Tue Jul 6 – Fri Jul 9 uses 4 PTO days and gives you a 9-day break (Sat Jul 3 – Sun Jul 11). Want those dates, or shift them?";
export const oooText = (w: Win) => "Hi, thanks for your note. I’m out of the office " + w.range + " and back on " + w.back + ". For anything urgent, please contact Dana Cole. I’ll reply as soon as I’m back.\n\nBest,\nSam";
export const slackText = (w: Win) => "Hi team, I’ll be out " + w.range + " and back " + w.back + ". Dana Cole is my backup for anything urgent, and the Northwind renewal notes are in the shared doc so nothing should be blocked. Enjoy the long weekend!";
export const PREP_DRAFT = "Hi Tom, Priya,\n\nThanks for making time Tuesday. Ahead of our renewal check-in I’ll bring two pricing options and an updated onboarding timeline. If there’s anything you’d like covered first, tell me and I’ll add it to the agenda.\n\nBest,\nSam";
export const financeNote = (terms: string) => "Heads up, Finance: Dana Cole approved " + terms + " on the Northwind renewal ($84,000 ARR, demo). Requested by Sam Rivera. The Deal Desk recommendation and the Finance agent check are in audit entry AUD-2041.";
export const ATLAS_POST = "Atlas update: 3 tickets are running late (ATL-212, ATL-231, ATL-244) and Ravi is over capacity next sprint. We’re asking the sponsor to move launch from Feb 16 to Mar 2. Details in the exec update doc.";

/* ---------- scenarios: agent chains ---------- */
export const DISCOUNT: Scenario = {
  id: "discount", chip: "Deal discount request", role: "Sales Rep", actor: "Sam Rivera · Sales Rep",
  query: "Request 15% off the Northwind renewal and route it for approval", T: 11.4, etaPer: 5, scale: 6, defaultSel: "dealdesk",
  nodes: [
    youN("Sam Rivera", "Sales Rep · requester", 80, 240),
    agentN("sales", "Sales agent", "Sales Ops", "Works for Sam", 270, 240, "acts only with Sam’s access", "ask", "ag-sales", "Sales"),
    toolN("salesforce", "Salesforce", "Deal records", 270, 375, "margin hidden for Sam", "lock"),
    agentN("dealdesk", "Deal Desk agent", "Luis Ortega", "Pricing policy", 480, 115, "recommends only", "ask", "ag-dealdesk", "RevOps"),
    agentN("finance", "Finance agent", "Priya Nair", "Margin checks", 700, 105, "answers in policy terms", "ok", "ag-finance", "Finance"),
    toolN("netsuite", "NetSuite", "Billing + margin", 900, 105, "read by Finance only", "ok"),
    agentN("approvals", "Approvals agent", "Sales Ops", "Routes approvals", 560, 330, "routes only", "ask", "ag-approvals", "Sales leadership"),
    toolN("slack", "Slack", "Approval card", 740, 390, "posts to Dana", "ok"),
    personN("dana", "Dana Cole", "Sales Director", 905, 280, "approves over 10%", "ask"),
  ],
  steps: [
    st(1, "sales", "you", 0, 0.8, "Take request", "reading Sam’s request", "15% off, 1-yr renewal", "The Sales agent has your request…"),
    st(2, "salesforce", "sales", 0.8, 2.0, "Read deal", "reading the Northwind renewal", "Deal + 3 quotes read", "Reading the deal in Salesforce…", 4),
    st(3, "salesforce", "sales", 2.0, 2.6, "Margin blocked", "asking for margin fields", "Blocked: margin is hidden for Sales Reps", "Salesforce says margin is hidden for your role.", undefined, undefined, true),
    st(4, "dealdesk", "sales", 2.6, 3.8, "Check policy", "checking discount policy", "15% is over Sam’s 10% limit", "Deal Desk is checking policy…"),
    st(5, "finance", "dealdesk", 3.8, 4.4, "Margin question", "taking Deal Desk’s question", "Question accepted", "Deal Desk asked the Finance agent…"),
    st(6, "netsuite", "finance", 4.4, 5.4, "Billing + margin", "reading invoices", "24 invoices read", "The Finance agent is reading NetSuite…", 24),
    st(7, "finance", "netsuite", 5.4, 6.0, "Answer", "answering in policy terms", "Within policy at 12% / 2-yr", "Finance answered without sharing margin…"),
    st(8, "dealdesk", "finance", 6.0, 6.8, "Recommend", "drafting the counteroffer", "Recommends 12% / 2-yr", "Deal Desk recommends 12% on a 2-year term."),
    st(9, "salesforce", "sales", 6.8, 7.6, "Approval request", "creating the approval request", "AR-3187 created · deal unchanged", "Creating the approval request…", undefined, "route"),
    st(10, "approvals", "sales", 7.6, 8.4, "Brief Dana", "preparing Dana’s approval card", "Card ready", "The Approvals agent is briefing Dana…", undefined, "route"),
    st(11, "slack", "approvals", 8.4, 9.0, "Send to Dana", "posting the card to Dana", "Sent to Dana in Slack", "Sent to Dana in Slack.", undefined, "route"),
    st(12, "salesforce", "approvals", 9.0, 10.0, "Update deal", "applying the approved terms", "Deal updated", "Updating the deal…", undefined, "dana"),
    st(13, "finance", "approvals", 10.0, 10.8, "Finance note", "posting the Finance note", "Finance note posted", "Letting Finance know…", undefined, "dana"),
    st(14, "sales", "approvals", 10.8, 11.4, "Close out", "telling Sam", "Sam’s request marked done", "Wrapping up…", undefined, "dana"),
  ],
  edges: [
    ed("e1", "you", "sales", 0, 0.7, 0.12, "15% off Northwind, 1-yr renewal"),
    ed("e2", "sales", "salesforce", 0.8, 1.6, -0.15, "read the deal + quotes"),
    ed("e3", "sales", "dealdesk", 2.6, 3.3, 0.1, "can we do 15%?"),
    ed("e4", "dealdesk", "finance", 3.8, 4.4, -0.12, "is 15% or 12% within margin policy?"),
    ed("e5", "finance", "netsuite", 4.4, 5.0, -0.15, "invoices + margin"),
    ed("e6", "finance", "dealdesk", 5.4, 6.0, -0.12, "within policy at 12% on a 2-yr term; outside at 15%"),
    ed("e7", "dealdesk", "sales", 6.0, 6.5, -0.1, "recommend 12% / 2-yr"),
    ed("e8", "sales", "you", 6.4, 6.8, -0.18, "which terms go to Dana?"),
    ed("e9", "sales", "approvals", 7.2, 7.8, 0.1, "approval request AR-3187: {{terms}}"),
    ed("e10", "approvals", "slack", 8.4, 8.8, 0.12, "approval card"),
    ed("e11", "slack", "dana", 8.6, 9.0, 0.12, "approve {{terms}}?"),
    ed("e12", "dana", "approvals", 9.0, 9.5, -0.15, "{{verdict}} {{terms}}"),
    ed("e13", "approvals", "salesforce", 9.4, 10.0, 0.08, "apply approved terms", "dana"),
    ed("e14", "approvals", "finance", 10.0, 10.5, -0.1, "note for Finance", "dana"),
    ed("e15", "approvals", "sales", 10.6, 11.0, 0.12, "done: {{verdict}}", "dana"),
  ],
  gates: [
    {
      id: "route", at: 6.8, tool: "you", owner: "you", kind: "route", title: "Choose what goes to Dana",
      body: "You’re routing the request; Dana makes the call.",
      say: "Deal Desk recommends 12 percent on a two-year term. Send that to Dana, or send 15 percent as asked?", bubble: "Which terms go to Dana?", waitText: "Choose what goes to Dana",
      details: ["Creates an approval request in Salesforce. Deal fields don’t change until Dana approves."],
      options: [{ v: "A", label: "Send 12% / 2-yr to Dana" }, { v: "B", label: "Send 15% as asked" }],
    },
    {
      id: "dana", at: 9.0, tool: "dana", owner: "dana", kind: "signoff", title: "Northwind renewal discount",
      body: "Sam Rivera asks for {{terms}} on the Northwind renewal ($84,000 ARR, demo).",
      say: "Approve {{terms}} on the Northwind renewal?", bubble: "Approve {{terms}}?", waitText: "Waiting on Dana Cole",
      details: ["Deal Desk: 12% / 2-yr is within policy; 15% / 1-yr is outside", "{{margin}}", "Policy: 10–15% needs a Sales Director"],
      options: [{ v: "approve", label: "Approve {{terms}}" }, { v: "decline", label: "Decline" }],
    },
  ],
  lanes: ["sales", "salesforce", "dealdesk", "finance", "netsuite", "approvals", "slack", "dana"],
  holds: {},
  share: {
    sales: { sec: 1.4, pct: 12, cost: 0.02, manual: 5 }, salesforce: { sec: 3.4, pct: 30, cost: 0.04, manual: 10 }, dealdesk: { sec: 2.0, pct: 18, cost: 0.05, manual: 12 },
    finance: { sec: 2.0, pct: 18, cost: 0.04, manual: 8 }, netsuite: { sec: 1.0, pct: 9, cost: 0.02, manual: 6 }, approvals: { sec: 0.8, pct: 7, cost: 0.01, manual: 4 }, slack: { sec: 0.6, pct: 6, cost: 0.01, manual: 2 },
  },
  detail: {
    you: dt("Sam asked for the discount and chose which terms went to Dana.", ["Asked for 15% off the Northwind renewal, 1-year", "Chose what went to Dana"], [], [], { can: ["Discounts up to 10% on your own"], ask: ["Anything over 10% goes to a Sales Director"], never: ["See margin or cost fields"] }),
    sales: dt("Sam’s team agent. It takes Sam’s requests, asks other teams’ agents, and acts only with Sam’s access.", ["Read the deal in Salesforce", "Asked for margin fields: blocked for Sam’s role", "Asked Deal Desk whether 15% works", "Created approval request AR-3187 after Sam chose"], ["Northwind opportunity and 3 quotes"], ["1 approval request. Deal fields unchanged until Dana approves."], { can: ["Read Sam’s deals", "Ask other teams’ agents"], ask: ["Create approval requests"], never: ["See margin fields for Sam", "Approve discounts"], decided: ["Which agents to ask", "How to phrase the request"], handed: ["Which terms go to Dana → Sam"] }),
    salesforce: dt("Deal records. Margin fields stay hidden for Sam’s role.", ["Returned the deal and 3 quotes", "Refused the margin fields for Sam’s role", "Created approval request AR-3187", "Updated the deal after Dana decided"], ["Opportunity: Northwind renewal, $84,000 ARR (demo)", "3 quotes"], ["AR-3187 created", "Deal terms changed only after Dana approved"]),
    dealdesk: dt("RevOps’ agent. It applies pricing policy and recommends terms. Approvers decide.", ["Checked tiers: rep 10%, director 15%, VP 20%", "Asked the Finance agent about margin at 15% and 12%", "Recommended 12% on a 2-year term"], ["Deal summary from the Sales agent", "Finance agent’s policy answer (no margin numbers)"], ["Nothing. It recommends only."], { can: ["Check pricing policy", "Ask the Finance agent"], ask: ["Recommend terms to the approver"], never: ["Approve discounts", "Edit deals", "Pass margin numbers to Sam"], decided: ["Policy tier: Sales Director (10–15%)", "Counteroffer: 12% with a 2-year term"], handed: ["Final call → Dana Cole"] }),
    finance: dt("Finance’s agent. It reads NetSuite and answers only in terms the requester may see.", ["Read 24 Northwind invoices", "Checked margin at 15% and 12% inside Finance", "Answered: within policy at 12% on a 2-yr term, outside at 15%", "{{margin}}"], ["NetSuite invoices and margin"], ["Posted the Finance note after Dana decided"], { can: ["Read billing and margin", "Answer policy questions"], ask: [], never: ["Send margin numbers to people without Finance access"], decided: ["What Sam’s role may see: policy fit, not numbers"], handed: ["Approval → Dana Cole"] }),
    netsuite: dt("Read by the Finance agent only.", ["Returned 24 invoices and margin data to the Finance agent"], ["Invoices (24)", "Margin by term"], ["Nothing. Read-only."]),
    approvals: dt("Sales leadership’s agent. It brings approval requests to the right approver and applies the decision.", ["Checked policy: over 10% needs a Sales Director", "Sent Dana an approval card in Slack", "Applied Dana’s decision to the deal and told Finance"], ["Approval request AR-3187", "Deal Desk recommendation"], ["Approved terms on the deal, after Dana"], { can: ["Route approvals", "Apply approved terms"], ask: [], never: ["Approve on anyone’s behalf"], decided: ["Who approves: Dana Cole, Sales Director"], handed: ["The decision → Dana Cole"] }),
    slack: dt("Delivered Dana’s approval card.", ["Posted one approval card to Dana"], [], ["1 message to Dana"]),
    dana: dt("Sales Director. She makes the call on discounts between 10% and 15%.", ["Got the approval card in Slack", "{{margin}}"], ["Request, recommendation, policy check"], [], { can: ["Approve up to 15%", "See margin"], ask: ["Over 15% → VP of Sales"], never: [] }),
  },
  policy: ["Policy · Discounts: reps up to 10%, Sales Directors up to 15%, VP above.", "Margin stays inside Finance. Other agents get the policy answer only.", "Every agent-to-agent message is logged."],
  endLabel: "Done", inline: "Policy: over 10% needs a Sales Director (Dana Cole)", audit: "AUD-2041", receipt: { time: "11 sec", cost: "$0.19", saved: "~40 min" },
  spoken: "Done. Dana {{verdict}} {{terms}} on the Northwind renewal.",
  playName: "Deal discount request", banner: "Running play: Deal discount request · by RevOps · Official",
  result: (d) => {
    const terms = d.route === "B" ? "15% / 1-yr" : "12% / 2-yr";
    const sent: ResRow = { tool: "you", text: d.route === "B" ? "You sent 15% / 1-yr to Dana, as asked" : "You sent 12% / 2-yr to Dana (you asked for 15% / 1-yr)", status: "done" };
    const fin: ResRow = { tool: "finance", text: "Finance agent: within policy at 12% on a 2-yr term, outside at 15%", status: "done" };
    const blk: ResRow = { tool: "salesforce", text: "Margin fields blocked for your role. Agents passed on only the policy answer", status: "blocked" };
    if (d.dana === "decline") return { headline: "Dana declined " + terms, rows: [sent, fin, { tool: "dana", text: "Dana Cole declined. The deal is unchanged", status: "done" }, blk], extra: ["Finance wasn’t notified. Every agent-to-agent message is in the audit trail."], pick: [0, 2] };
    return { headline: "Approved: " + terms + " on the Northwind renewal", rows: [
      sent, fin,
      { tool: "dana", text: "Dana Cole approved " + terms, status: "done" },
      { tool: "salesforce", text: "Deal updated to " + terms + " (AR-3187 closed)", status: "done" },
      { tool: "slack", text: "Finance note posted to #finance", status: "done", draft: financeNote(terms) },
      blk,
    ], extra: [], pick: [2, 3, 4] };
  },
};

export const ONBOARDING: Scenario = {
  id: "onboarding", chip: "Onboard a new hire", role: "IT / HR", actor: "Jordan Ellis · People Ops",
  query: "Priya Shah starts Monday as an AE.", T: 10.0, etaPer: 9, scale: 9, defaultSel: "salesforce",
  nodes: [
    youN("Jordan Ellis", "Requester", 70, 245),
    agentN("people", "People Ops agent", "Nadia Park", "Joiners + leavers", 220, 110, "runs the checklist", "ok", "ag-people", "People Ops"),
    toolN("workday", "Workday", "HR record", 245, 260, "read-only", "ok"),
    toolN("okta", "Okta", "Identity", 440, 245, "creates accounts", "ask"),
    toolN("google", "Google Workspace", "Mailbox + Drive", 650, 95, "creates account", "ok"),
    toolN("slack", "Slack", "Channels", 850, 175, "adds to channels", "ok"),
    toolN("salesforce", "Salesforce", "Seat + profile", 690, 262, "needs manager OK", "ask"),
    personN("marcus", "Marcus Webb", "Priya’s manager", 880, 355, "approves access", "ask"),
    agentN("itagent", "IT agent", "Morgan Lee", "Devices", 440, 400, "orders hardware", "ask", "ag-it", "IT"),
    toolN("servicenow", "ServiceNow", "IT tickets", 610, 425, "laptop ticket", "ask"),
    toolN("calendar", "Google Calendar", "First week", 220, 405, "creates events", "ask", "calendar"),
  ],
  steps: [
    st(0, "people", "you", 0, 0.6, "Take request", "reading Jordan’s request", "New hire: Priya Shah, AE", "The People Ops agent has your request…"),
    st(1, "workday", "people", 0.6, 1.2, "Start date", "confirming the start date", "Start Mon Dec 14 confirmed", "Checking Workday…"),
    st(2, "okta", "workday", 1.2, 2.6, "Create identity", "creating Priya’s identity", "Identity created", "Creating her identity in Okta…"),
    st(3, "google", "okta", 2.6, 4.0, "Workspace account", "provisioning mailbox, Drive, calendar", "Account + mailbox ready", "Setting up Google Workspace…", 3),
    st(4, "slack", "okta", 4.0, 5.2, "Add to channels", "adding to channels", "Added to 6 channels", "Adding her to Slack channels…", 6),
    st(5, "salesforce", "okta", 5.2, 6.2, "Request seat", "requesting an AE seat", "Request sent to Marcus Webb", "Requesting a Salesforce seat…", undefined, "sfdc"),
    st(6, "itagent", "people", 6.2, 6.8, "Hardware", "picking the AE hardware kit", "Kit chosen", "The IT agent is picking her kit…", undefined, "sfdc"),
    st(8, "servicenow", "itagent", 6.8, 8.0, "Order laptop", "ordering laptop, dock, headset", "Laptop ordered (INC0041872)", "Ordering her laptop…", 3, "sfdc"),
    st(7, "calendar", "workday", 8.0, 10.0, "First-week meetings", "booking first-week meetings", "9 events booked", "Booking first-week meetings…", 9, "sfdc"),
  ],
  edges: [
    ed("o0", "you", "people", 0, 0.5, 0.1, "Priya Shah starts Monday as an AE"), ed("o1", "people", "workday", 0.6, 1.1, 0.1, "read hire record"), ed("o2", "workday", "okta", 1.2, 1.9, 0.1, "name + start date"),
    ed("o3", "okta", "google", 2.6, 3.3, -0.12, "identity"), ed("o4", "okta", "slack", 4.0, 4.7, -0.1, "identity"),
    ed("o5", "okta", "salesforce", 5.2, 5.8, 0.1, "AE profile"), ed("o6", "salesforce", "marcus", 6.2, 6.9, 0.1, "seat request"),
    ed("o7", "people", "itagent", 6.2, 6.7, -0.12, "laptop + dock for Priya", "sfdc"), ed("o9", "itagent", "servicenow", 6.8, 7.3, 0.1, "hardware ticket", "sfdc"), ed("o8", "workday", "calendar", 8.0, 8.7, 0.12, "start date"),
  ],
  gates: [{
    id: "sfdc", at: 5.2, tool: "salesforce", kind: "approve", title: "Request Salesforce access from Marcus Webb",
    body: "Salesforce AE seats need her manager’s approval. Okta, Google and Slack are already set up for Priya.",
    say: "Send the Salesforce access request for Priya Shah to her manager, Marcus Webb? Say approve, or decline.", bubble: "Seat request ready, needs your OK", waitText: "Needs your OK to request Salesforce access",
    details: ["Role: Account Executive · profile: AE, own pipeline only", "Policy: new CRM seats need manager approval", "Routes to: Marcus Webb, Sales Manager"], options: [{ v: "approve", label: "Send request to Marcus Webb" }, { v: "edit", label: "Edit request" }],
  }],
  lanes: ["people", "workday", "okta", "google", "slack", "salesforce", "itagent", "servicenow", "calendar", "marcus"],
  holds: {
    salesforce: { label: "Waiting on Marcus Webb", bubble: "Seat request with Marcus", kind: "person", from: 6.2, gate: "sfdc" },
    marcus: { label: "Waiting on Marcus", bubble: "Approve Salesforce AE seat for Priya", kind: "person", from: 6.2, gate: "sfdc" },
  },
  share: {
    workday: { sec: 1.2, pct: 12, cost: 0.01, manual: 4 }, okta: { sec: 1.4, pct: 14, cost: 0.02, manual: 6 }, google: { sec: 1.4, pct: 14, cost: 0.02, manual: 8 },
    slack: { sec: 1.2, pct: 12, cost: 0.01, manual: 5 }, salesforce: { sec: 1.0, pct: 10, cost: 0.02, manual: 6 }, servicenow: { sec: 1.8, pct: 18, cost: 0.03, manual: 10 }, calendar: { sec: 2.0, pct: 20, cost: 0.03, manual: 15 },
  },
  detail: {
    you: dt("You started the run and approve the one step that needs a person.", ["Asked: Priya Shah starts Monday as an AE", "Approved the Salesforce seat request"], [], []),
    people: dt("People Ops’ agent. It runs the joiner checklist and hands device work to the IT agent.", ["Read the hire record", "Set up identity, Workspace and Slack", "Asked the IT agent for Priya’s laptop"], ["Hire record"], ["Nothing on its own"], { can: ["Read hire records", "Start joiner checklists"], ask: ["Requests that need a manager"], never: ["Pay data"], decided: ["Checklist order"], handed: ["Salesforce seat → Marcus Webb"] }),
    itagent: dt("IT’s agent. It picks the standard kit and files the order in ServiceNow.", ["Picked the AE kit", "Filed ServiceNow ticket INC0041872"], ["Standard AE hardware kit"], ["1 ticket"], { can: ["Order standard kits"], ask: ["Non-standard hardware"], never: ["Approve its own spend"], decided: ["Standard AE kit"], handed: [] }),
    workday: dt("Confirmed the start date from the hire record.", ["Read Priya’s hire record: AE, reports to Marcus Webb, starts Mon Dec 14"], ["Hire record (name, role, start date, manager)"], ["Nothing"]),
    okta: dt("Created Priya’s identity so every other account hangs off one login.", ["Created identity priya.shah", "Assigned the Sales group"], ["Hire record fields from Workday"], ["1 identity created", "Group: Sales"]),
    google: dt("Created her Workspace account, mailbox and Drive.", ["Created mailbox and Drive", "Added her to the Sales calendar group"], ["Okta identity"], ["1 Workspace account created"]),
    slack: dt("Added Priya to six standard channels.", ["Added to #sales, #sales-wins, #deals, #announcements and 2 more"], ["Channel list for the Sales group"], ["6 channel memberships"]),
    salesforce: dt("Asked for an AE seat. Seats need her manager’s approval, so this waits.", ["Prepared an AE seat request", "Sent it to Marcus Webb after your OK"], ["AE profile template"], ["Created 1 access request. No seat is active yet."]),
    servicenow: dt("Ordered Priya’s laptop and accessories through IT.", ["Opened ticket INC0041872", "Ordered laptop, dock and headset"], ["Standard AE hardware kit"], ["1 ticket, 3 items ordered"]),
    calendar: dt("Booked Priya’s first-week meetings.", ["Created 9 events: welcome, IT setup, manager 1:1, team intros"], ["Marcus Webb’s and the team’s free/busy"], ["9 events created (invites sent after your OK)"]),
    marcus: dt("Priya’s manager approves her Salesforce seat.", ["Receives the seat request"], [], [], { can: ["Approve or decline the seat"], ask: [], never: [] }),
  },
  policy: ["Policy · New-hire access: identity first, then app accounts from the role template.", "Salesforce seats need manager approval.", "Every step is written to the audit trail."],
  endLabel: "Waiting on Marcus Webb (Salesforce access)", inline: "Policy: Salesforce seats need manager approval", audit: "AUD-2057", receipt: { time: "10 sec", cost: "$0.14", saved: "~54 min" },
  spoken: "Priya is set up. Her identity, Google account, Slack channels, laptop order and first-week meetings are done. The Salesforce seat is waiting on Marcus Webb.",
  playName: "New-hire onboarding", banner: "Running play: New-hire onboarding · by Nadia Park · Official",
  result: (d) => ({ headline: d.sfdc === "decline" ? "Priya is set up, minus Salesforce" : "Priya Shah is set up for Monday", rows: [
    { tool: "workday", text: "Start date confirmed: Mon Dec 14", status: "done" },
    { tool: "okta", text: "Identity created. Google, Slack and Salesforce accounts follow from it", status: "done" },
    { tool: "google", text: "Mailbox and Drive ready", status: "done" },
    { tool: "slack", text: "Added to 6 channels", status: "done" },
    d.sfdc === "decline" ? { tool: "salesforce", text: "Seat request not sent", status: "done" as const } : { tool: "person", text: "Salesforce seat waiting on Marcus Webb", status: "waiting" as const, initials: "MW" },
    { tool: "servicenow", text: "Laptop, dock and headset ordered (INC0041872)", status: "done" },
    { tool: "calendar", text: "9 first-week meetings booked", status: "done" },
  ], extra: ["We’ll notify you when Marcus approves."] }),
  long: undefined,
} as Scenario;

export const OFFBOARDING: Scenario = {
  id: "offboarding", chip: "Offboard an employee", role: "IT / HR", actor: "Jordan Ellis · People Ops",
  query: "Elena’s last day is Friday.", T: 9.4, etaPer: 8, scale: 8, defaultSel: "itagent",
  nodes: [
    youN("Jordan Ellis", "Requester", 70, 240),
    agentN("people", "People Ops agent", "Nadia Park", "Joiners + leavers", 250, 240, "runs the checklist", "ok", "ag-people", "People Ops"),
    toolN("workday", "Workday", "HR record", 250, 90, "payroll locked", "lock"),
    toolN("salesforce", "Salesforce", "Open deals", 470, 90, "reassigns deals", "ask"),
    toolN("google", "Google Workspace", "Drive + mail", 470, 240, "transfers files", "ask"),
    agentN("itagent", "IT agent", "Morgan Lee", "Devices", 470, 390, "laptop returns", "ask", "ag-it", "IT"),
    toolN("servicenow", "ServiceNow", "IT tickets", 690, 400, "return ticket", "ok"),
    agentN("security", "Security agent", "Security team", "Access changes", 690, 200, "schedules removal", "ask", "ag-security", "Security"),
    toolN("okta", "Okta", "Identity", 900, 120, "removal scheduled", "ask"),
    toolN("slack", "Slack", "Workspace", 900, 320, "deactivation scheduled", "ask"),
  ],
  steps: [
    st(1, "people", "you", 0, 0.6, "Take request", "reading Jordan’s request", "Leaver: Elena Ruiz", "The People Ops agent has your request…"),
    st(2, "workday", "people", 0.6, 1.4, "HR record", "reading Elena’s HR record", "Account Executive · last day Fri Dec 11", "Reading Workday…"),
    st(3, "salesforce", "people", 1.4, 3.0, "Reassign deals", "reassigning deals", "12 deals moved to Marcus Webb", "Reassigning deals…", 12, "confirm"),
    st(4, "google", "people", 3.0, 4.4, "Transfer files", "transferring Drive files", "38 files transferred", "Transferring Drive files…", 38, "confirm"),
    st(5, "workday", "people", 4.4, 5.0, "Final pay blocked", "flagging final pay", "Blocked: payroll is locked for agents. Payroll team notified", "Payroll is locked, so the Payroll team was notified.", undefined, "confirm", true),
    st(6, "itagent", "people", 4.4, 5.2, "Laptop return", "planning the laptop return", "Return planned", "The IT agent is handling the laptop…", undefined, "confirm"),
    st(7, "servicenow", "itagent", 5.2, 6.2, "Return ticket", "opening return ticket and label", "Ticket + prepaid label sent", "Opening the return ticket…", 2, "confirm"),
    st(8, "security", "people", 6.2, 7.0, "Plan removal", "checking app assignments", "4 apps to remove", "The Security agent is planning access removal…", undefined, "confirm"),
    st(9, "okta", "security", 7.0, 8.4, "Schedule removal", "scheduling access removal", "Removal scheduled Fri 5:00 PM", "Scheduling access removal…", 4, "confirm"),
    st(10, "slack", "security", 8.4, 9.4, "Schedule deactivation", "scheduling deactivation", "Deactivation scheduled", "Scheduling Slack deactivation…", undefined, "confirm"),
  ],
  edges: [
    ed("f1", "you", "people", 0, 0.5, 0.1, "Elena’s last day is Friday"),
    ed("f2", "people", "workday", 0.6, 1.1, 0.1, "read HR record"),
    ed("f3", "people", "salesforce", 1.4, 2.0, -0.1, "reassign 12 deals to Marcus", "confirm"),
    ed("f4", "people", "google", 3.0, 3.5, 0.08, "transfer Drive to Marcus", "confirm"),
    ed("f5", "people", "itagent", 4.4, 4.9, -0.1, "return Elena’s laptop", "confirm"),
    ed("f6", "itagent", "servicenow", 5.2, 5.7, 0.1, "return ticket + label", "confirm"),
    ed("f7", "people", "security", 6.2, 6.8, -0.12, "remove access Fri 5 PM", "confirm"),
    ed("f8", "security", "okta", 7.0, 7.5, -0.1, "schedule removal", "confirm"),
    ed("f9", "security", "slack", 8.4, 8.9, 0.1, "schedule deactivation", "confirm"),
  ],
  gates: [{
    id: "confirm", at: 1.4, tool: "you", owner: "you", kind: "approve", title: "Offboard Elena Ruiz, Account Executive · last day Fri Dec 11",
    body: "Nothing changes until you confirm. After that, agents reassign her work now and schedule access removal for Fri 5:00 PM.",
    say: "Offboard Elena Ruiz, last day Friday December 11? Say approve, or decline.", bubble: "Confirm Elena’s offboarding", waitText: "Confirm Elena’s offboarding",
    details: ["Now: 12 deals and 38 Drive files go to Marcus Webb · laptop return via the IT agent", "Fri 5:00 PM: access removed from Okta, Google, Slack, Salesforce", "Reversible until Friday 5:00 PM"],
    options: [{ v: "approve", label: "Confirm offboarding" }, { v: "decline", label: "Not yet" }],
  }],
  lanes: ["people", "workday", "salesforce", "google", "itagent", "servicenow", "security", "okta", "slack"],
  holds: {
    okta: { label: "Scheduled Fri 5:00 PM", bubble: "Removal scheduled", kind: "sched", from: 8.4, gate: "confirm" },
    slack: { label: "Scheduled Fri 5:00 PM", bubble: "Deactivation scheduled", kind: "sched", from: 9.4, gate: "confirm" },
    itagent: { label: "Waiting on IT team (wipe)", bubble: "Data wipe needs IT sign-off", kind: "person", from: 6.2, gate: "confirm" },
  },
  share: {
    people: { sec: 1.2, pct: 12, cost: 0.02, manual: 5 }, salesforce: { sec: 1.6, pct: 17, cost: 0.03, manual: 12 }, google: { sec: 1.4, pct: 15, cost: 0.03, manual: 10 }, itagent: { sec: 0.8, pct: 8, cost: 0.02, manual: 6 },
    servicenow: { sec: 1.0, pct: 11, cost: 0.02, manual: 10 }, security: { sec: 0.8, pct: 8, cost: 0.02, manual: 5 }, okta: { sec: 1.4, pct: 15, cost: 0.02, manual: 8 }, slack: { sec: 1.0, pct: 10, cost: 0.01, manual: 4 },
  },
  detail: {
    you: dt("Jordan started the run and confirmed the offboarding.", ["Asked: Elena’s last day is Friday", "Confirmed the offboarding"], [], []),
    people: dt("People Ops’ agent. It runs the leaver checklist and hands device and access work to IT and Security agents.", ["Read Elena’s HR record", "Reassigned deals and files to Marcus Webb", "Asked the IT agent for the laptop return", "Asked the Security agent to schedule access removal"], ["HR record: role, last day, manager"], ["12 deals and 38 files reassigned"], { can: ["Read HR records", "Reassign work to the manager"], ask: ["Starting an offboarding"], never: ["Payroll and pay data"], decided: ["Who gets her work: Marcus Webb"], handed: ["Final pay → Payroll team"] }),
    workday: dt("Read Elena’s HR record. Payroll is locked for agents, so final pay went to the Payroll team.", ["Read role, last day and manager", "Refused final-pay changes: payroll is locked"], ["Last day and termination type"], ["No payroll changes"], { never: ["Payroll and pay data", "Pay changes", "Other people’s records"] }),
    salesforce: dt("Reassigned Elena’s open deals to her manager.", ["Moved 12 open deals to Marcus Webb", "Scheduled seat removal for Fri 5:00 PM"], ["Open opportunities owned by Elena"], ["12 deals reassigned"]),
    google: dt("Transferred Elena’s Drive files and scheduled the account suspension.", ["Transferred 38 files to Marcus Webb", "Scheduled suspension for Fri 5:00 PM"], ["File ownership list (not contents)"], ["38 files changed owner"]),
    itagent: dt("IT’s agent. It handled the laptop return in ServiceNow and handed the data wipe to the IT team.", ["Opened return ticket INC0042210", "Sent a prepaid shipping label", "Asked the IT team to confirm the wipe"], ["Device record for Elena’s laptop"], ["1 ticket, 1 label"], { can: ["Open return tickets", "Generate shipping labels"], ask: ["Wipe or retire a device"], never: ["Access device contents"], decided: ["Return by prepaid label"], handed: ["Data wipe → IT team"] }),
    servicenow: dt("Holds the laptop return ticket.", ["Created INC0042210 and a prepaid label"], ["Device record"], ["1 ticket"]),
    security: dt("Security’s agent. It schedules access changes and checks them against policy.", ["Listed Elena’s 4 app assignments", "Scheduled removal in Okta for Fri 5:00 PM", "Scheduled Slack deactivation"], ["App assignments (4)"], ["4 removals scheduled"], { can: ["Schedule access removal"], ask: ["Immediate removal"], never: ["Change admin roles"], decided: ["Removal time: last working hour"], handed: [] }),
    okta: dt("Scheduled removal of Elena’s identity for Fri 5:00 PM.", ["Scheduled identity removal", "Queued app unassignment: Google, Slack, Salesforce"], ["Elena’s app assignments (4)"], ["4 removals scheduled"]),
    slack: dt("Scheduled deactivation of Elena’s Slack account.", ["Scheduled deactivation for Fri 5:00 PM"], ["Account status"], ["1 deactivation scheduled"]),
  },
  policy: ["Policy · Offboarding: access ends at the last working hour, files go to the manager.", "Payroll is locked for agents. The Payroll team is notified instead.", "Every agent-to-agent message is logged."],
  endLabel: "Scheduled Fri 5:00 PM", inline: "Policy: payroll stays locked for agents", audit: "AUD-2063", receipt: { time: "9 sec", cost: "$0.17", saved: "~55 min" },
  spoken: "Done. Elena’s deals and files are with Marcus, her laptop return is underway, and access removal is scheduled for Friday at 5 PM. IT still needs to confirm the data wipe.",
  playName: "Offboarding checklist", banner: "Running play: Offboarding checklist · by Nadia Park · Official", countdown: "Access ends Fri Dec 11, 5:00 PM (demo)",
  result: (d) => d.confirm === "decline"
    ? { headline: "Nothing changed", rows: [{ tool: "workday", text: "Read Elena’s HR record. Nothing was reassigned or scheduled", status: "done" }], extra: ["You chose not yet. Run it again when you’re ready."] }
    : { headline: "Elena’s offboarding is scheduled", rows: [
      { tool: "salesforce", text: "12 open deals reassigned to Marcus Webb", status: "done" },
      { tool: "google", text: "38 Drive files transferred to Marcus Webb", status: "done" },
      { tool: "itagent", text: "IT agent opened laptop return INC0042210 and sent a prepaid label", status: "done" },
      { tool: "person", text: "Data wipe waits for the IT team’s sign-off", status: "waiting", initials: "IT" },
      { tool: "okta", text: "Access removal scheduled for Fri 5:00 PM: Okta, Google, Slack, Salesforce", status: "sched" },
      { tool: "workday", text: "Final pay is locked for agents. Payroll team notified", status: "blocked" },
    ], extra: ["Reversible until Fri 5:00 PM."] },
};

export const MARKETING: Scenario = {
  id: "marketing", chip: "Launch a campaign", role: "Marketing Manager", actor: "Maya Chen · Marketing Manager",
  query: "Launch the spring webinar campaign.", T: 8.8, etaPer: 9, scale: 9, defaultSel: "hubspot",
  nodes: [
    youN("Maya Chen", "Requester", 70, 245),
    toolN("hubspot", "HubSpot", "Segments + email", 300, 120, "sending needs approval", "ask"),
    toolN("linkedin", "LinkedIn", "Social", 300, 375, "draft only", "lock"),
    toolN("netsuite", "NetSuite", "Budget", 560, 105, "read-only", "ok"),
    toolN("asana", "Asana", "Launch tasks", 560, 385, "creates tasks", "ok"),
    agentN("brand", "Brand agent", "Brand team", "Guidelines check", 810, 165, "Brand team signs off", "ask", "ag-brand", "Brand"),
    agentN("legal", "Legal agent", "Legal team", "Claims check", 810, 335, "Legal signs off", "ask", "ag-legal", "Legal"),
  ],
  steps: [
    st(1, "hubspot", "you", 0, 2.0, "Top segments", "ranking segments", "3 segments · 18,420 contacts", "Checking HubSpot…", 14),
    st(2, "hubspot", "hubspot", 2.0, 3.6, "Draft email", "drafting email variants", "Email drafted (3 subject lines)", "Drafting the email…", 3),
    st(3, "linkedin", "hubspot", 3.6, 4.8, "Draft post", "drafting the LinkedIn post", "Post drafted", "Drafting the LinkedIn post…"),
    st(4, "netsuite", "linkedin", 4.8, 6.0, "Check budget", "checking budget lines", "$12,400 of $18,000 left", "Checking the NetSuite budget…", 5),
    st(5, "asana", "netsuite", 6.0, 7.4, "Launch tasks", "creating launch tasks", "9 tasks created", "Creating launch tasks in Asana…", 9),
    st(6, "hubspot", "asana", 7.4, 8.4, "Submit for review", "submitting for review", "Sent to Brand + Legal", "Sending to Brand and Legal review…", undefined, "review"),
  ],
  edges: [
    ed("m1", "you", "hubspot", 0, 0.7, -0.1, "your brief"), ed("m2", "hubspot", "linkedin", 3.6, 4.3, 0.12, "same message"),
    ed("m3", "linkedin", "netsuite", 4.8, 5.5, 0.12, "budget ask"), ed("m4", "netsuite", "asana", 6.0, 6.7, 0.12, "approved spend"),
    ed("m5", "asana", "brand", 7.4, 8.0, -0.1, "drafts + tasks"), ed("m6", "asana", "legal", 7.5, 8.2, 0.1, "claims"),
  ],
  gates: [{
    id: "review", at: 7.4, tool: "hubspot", kind: "approve", title: "Submit to Brand and Legal review",
    body: "Nothing is sent or scheduled until both reviews approve. The email, the LinkedIn post and every claim go to review first.",
    say: "Submit the email, the LinkedIn post and the claims to Brand and Legal review? Nothing is sent until both approve. Say approve, or decline.", bubble: "Drafts ready, needs your OK", waitText: "Needs your OK to submit for review",
    details: ["Email: 3 subject lines · LinkedIn: 1 post", "Reviews: Brand (tone) and Legal (claims)", "Nothing is scheduled or sent before both approve"], options: [{ v: "approve", label: "Submit to Brand and Legal" }, { v: "edit", label: "Edit request" }],
  }],
  lanes: ["hubspot", "linkedin", "netsuite", "asana", "brand", "legal"],
  holds: {
    brand: { label: "Waiting on Brand review", bubble: "Review tone and design", kind: "person", from: 8.4, gate: "review" },
    legal: { label: "Waiting on Legal review", bubble: "Review claims in the email", kind: "person", from: 8.4, gate: "review" },
    hubspot: { label: "Send blocked until both approve", bubble: "Scheduling blocked until review", kind: "person", from: 8.4, gate: "review" },
  },
  share: {
    hubspot: { sec: 4.2, pct: 48, cost: 0.06, manual: 25 }, linkedin: { sec: 1.2, pct: 14, cost: 0.02, manual: 8 },
    netsuite: { sec: 1.2, pct: 14, cost: 0.02, manual: 10 }, asana: { sec: 1.4, pct: 16, cost: 0.02, manual: 12 },
  },
  detail: {
    you: dt("You asked for the launch and decide when it goes to review.", ["Asked to launch the spring webinar campaign", "Approved sending drafts to review"], [], []),
    hubspot: dt("Picked the best segments and drafted the email. Nothing can be sent without approval.", ["Ranked 14 segments by past webinar sign-ups", "Drafted the email with 3 subject lines", "Submitted the draft to Brand and Legal"], ["Segment performance (last 4 webinars)"], ["Draft email only. Nothing scheduled or sent."], { never: ["Export contact lists", "Send without Brand + Legal approval"] }),
    linkedin: dt("Drafted a LinkedIn post in the same voice.", ["Drafted 1 post for the webinar"], ["Webinar summary"], ["Draft only. Nothing published."]),
    netsuite: dt("Checked the campaign budget.", ["Read the Q1 marketing budget lines"], ["5 budget lines (read-only)"], ["Nothing"]),
    asana: dt("Created the launch tasks.", ["Created 9 tasks in Spring webinar: assets, landing page, QA, send windows"], ["Launch project template"], ["9 tasks created"]),
    brand: dt("Brand reviews tone and design before anything is scheduled.", ["Receives the email and post"], [], [], { can: ["Approve or request edits"], ask: [], never: [] }),
    legal: dt("Legal reviews claims before anything is scheduled.", ["Receives the claims list"], [], [], { can: ["Approve or request edits"], ask: [], never: [] }),
  },
  policy: ["Policy · Marketing claims: Legal reviews every claim before send.", "Brand review is required for external email and social.", "Nothing is sent or scheduled without both approvals."],
  endLabel: "Waiting on Brand review", inline: "Policy: Brand and Legal review before any send", audit: "AUD-2071", receipt: { time: "9 sec", cost: "$0.13", saved: "~55 min" },
  spoken: "The campaign is drafted and submitted. It is waiting on Brand and Legal review, and nothing will be sent until both approve.",
  playName: "Campaign launch",
  result: (d) => d.review === "decline"
    ? { headline: "Drafts kept, nothing submitted", rows: [{ tool: "hubspot", text: "Email draft saved in HubSpot. Nothing sent", status: "done" }, { tool: "linkedin", text: "Post draft saved. Nothing published", status: "done" }], extra: ["You declined to submit for review."] }
    : { headline: "Launch is drafted and waiting on review", rows: [
      { tool: "hubspot", text: "3 top segments (18,420 contacts) and an email with 3 subject lines drafted", status: "done" },
      { tool: "linkedin", text: "LinkedIn post drafted. Nothing published", status: "done" },
      { tool: "netsuite", text: "Budget checked: $12,400 of $18,000 left", status: "done" },
      { tool: "asana", text: "9 launch tasks created", status: "done" },
      { tool: "person", text: "Waiting on Brand review", status: "waiting", initials: "BR" },
      { tool: "person", text: "Waiting on Legal review of claims", status: "waiting", initials: "LR" },
    ], extra: ["Nothing is sent or scheduled until both approve."] },
};

export const PROJECT: Scenario = {
  id: "project", chip: "Project status", role: "Project Manager", actor: "Theo Brandt · Project Manager",
  query: "Where’s Project Atlas, and what’s slipping?", T: 9.0, etaPer: 6, scale: 6, defaultSel: "jira",
  nodes: [
    youN("Theo Brandt", "Requester", 70, 245),
    toolN("jira", "Jira", "Sprint progress", 290, 110, "read-only; dates need OK", "ask"),
    toolN("calendar", "Google Calendar", "Capacity", 520, 95, "free/busy only", "ok", "calendar"),
    toolN("workday", "Workday", "PTO + roles", 750, 110, "no pay data", "lock"),
    toolN("docs", "Google Docs", "Exec update", 750, 300, "your folder only", "ok"),
    toolN("slack", "Slack", "Team post", 520, 300, "draft only", "lock"),
    personN("sponsor", "Rae Mitchell", "Project sponsor", 290, 385, "approves launch date", "ask"),
  ],
  steps: [
    st(1, "jira", "you", 0, 2.4, "Read sprint", "reading Atlas tickets", "48 tickets read, 3 late", "Checking Jira…", 48),
    st(2, "calendar", "jira", 2.4, 3.8, "Team capacity", "checking team calendars", "6 calendars checked", "Checking team capacity…", 6),
    st(3, "workday", "calendar", 3.8, 5.0, "PTO + roles", "checking PTO and roles", "1 engineer over capacity", "Checking time off in Workday…", 6),
    st(4, "docs", "workday", 5.0, 6.6, "Exec update", "drafting the exec status update", "Exec update drafted", "Drafting the exec update…"),
    st(5, "slack", "docs", 6.6, 7.6, "Team post", "drafting the team post", "Draft ready, you send", "Drafting the team post…"),
    st(6, "jira", "slack", 7.6, 8.6, "Request date change", "requesting the launch date change", "Request sent to Rae Mitchell", "Sending the date change for approval…", undefined, "move"),
  ],
  edges: [
    ed("q1", "you", "jira", 0, 0.7, -0.1, "your question"), ed("q2", "jira", "calendar", 2.4, 3.0, -0.1, "late tickets + owners"),
    ed("q3", "calendar", "workday", 3.8, 4.4, -0.1, "who’s free"), ed("q4", "workday", "docs", 5.0, 5.7, 0.1, "findings"),
    ed("q5", "docs", "slack", 6.6, 7.2, 0.1, "summary"), ed("q6", "slack", "jira", 7.6, 8.1, 0.12, "decision"), ed("q7", "jira", "sponsor", 7.9, 8.6, 0.1, "date change"),
  ],
  gates: [{
    id: "move", at: 7.6, tool: "jira", kind: "approve", title: "Ask the sponsor to move launch to Mar 2",
    body: "Moving the Atlas launch date needs the project sponsor’s approval. Jira won’t change the date until Rae Mitchell approves.",
    say: "Request moving the Atlas launch date from February 16 to March 2? It needs approval from the project sponsor, Rae Mitchell. Say approve, or decline.", bubble: "Date change ready, needs your OK", waitText: "Needs your OK to request the date change",
    details: ["Launch: Feb 16 → Mar 2 (2 weeks)", "Reason: 3 late tickets, 1 overloaded engineer", "Approver: Rae Mitchell, project sponsor"], options: [{ v: "approve", label: "Send request to Rae Mitchell" }, { v: "edit", label: "Edit request" }],
  }],
  lanes: ["jira", "calendar", "workday", "docs", "slack", "sponsor"],
  holds: { sponsor: { label: "Waiting on Rae Mitchell", bubble: "Approve launch date change", kind: "person", from: 8.6, gate: "move" } },
  share: {
    jira: { sec: 3.4, pct: 38, cost: 0.05, manual: 15 }, calendar: { sec: 1.4, pct: 15, cost: 0.02, manual: 8 }, workday: { sec: 1.2, pct: 13, cost: 0.02, manual: 6 },
    docs: { sec: 1.6, pct: 18, cost: 0.04, manual: 20 }, slack: { sec: 1.0, pct: 11, cost: 0.01, manual: 5 },
  },
  detail: {
    you: dt("You asked where Atlas stands and decide what to escalate.", ["Asked: where’s Project Atlas, and what’s slipping?", "Approved the date-change request"], [], []),
    jira: dt("Read sprint progress, flagged 3 late tickets and, after your OK, asked to move the date.", ["Read 48 Atlas tickets", "Flagged ATL-212, ATL-231, ATL-244 as late", "Sent a date-change request (after your OK)"], ["Sprint board and ticket history"], ["1 change request. The launch date stays until the sponsor approves."]),
    calendar: dt("Checked who has room in the next sprint.", ["Read free/busy for 6 engineers"], ["Free/busy (no event details)"], ["Nothing"]),
    workday: dt("Checked PTO and roles, and found one overloaded engineer.", ["Found Ravi Menon over capacity: 128% with PTO and on-call"], ["Team PTO dates and roles"], ["Nothing"], { never: ["Pay data", "Other teams’ records", "Approve PTO"] }),
    docs: dt("Drafted the exec status update in your folder.", ["Drafted a one-page exec update with risk, slip and ask"], ["Findings from Jira, Calendar, Workday"], ["1 doc created in your folder"]),
    slack: dt("Drafted a team post. You press send.", ["Drafted a short post for #atlas"], [], ["Draft only. Nothing posted."]),
    sponsor: dt("Project sponsor approves moving the launch date.", ["Receives the date-change request"], [], [], { can: ["Approve or decline the new date"], ask: [], never: [] }),
  },
  policy: ["Policy · Project governance: launch dates change only with the sponsor’s approval.", "Capacity checks use free/busy and PTO dates, never pay data.", "Logged to audit trail."],
  endLabel: "Waiting on Rae Mitchell", inline: "Policy: launch dates change only with the sponsor’s OK", audit: "AUD-2078", receipt: { time: "8 sec", cost: "$0.14", saved: "~54 min" },
  spoken: "Atlas has 3 late tickets and one overloaded engineer. The exec update and team post are drafted for you. The launch date move is waiting on the sponsor.",
  playName: "Project status report",
  result: (d) => ({ headline: "Atlas is slipping by about two weeks", rows: [
    { tool: "jira", text: "3 late tickets: ATL-212, ATL-231, ATL-244 (of 48)", status: "done" },
    { tool: "workday", text: "Ravi Menon is at 128% next sprint (PTO + on-call)", status: "done" },
    { tool: "docs", text: "Exec status update drafted in your folder", status: "done" },
    { tool: "slack", text: "Team post drafted. You press send", status: "you", draft: ATLAS_POST },
    d.move === "decline" ? { tool: "jira", text: "Launch date unchanged. Request not sent", status: "done" as const } : { tool: "person", text: "Moving launch Feb 16 → Mar 2 is waiting on Rae Mitchell", status: "waiting" as const, initials: "RM" },
  ], extra: ["Capacity numbers come from free/busy and PTO dates only."] }),
};

export const PREP: Scenario = {
  id: "prep", chip: "Prep for my next two calls", role: "Sales Rep", actor: "Sam Rivera · Sales Rep",
  query: "Prep me for my next two calls", T: 8, etaPer: 4, scale: 4, defaultSel: "gmail",
  nodes: [
    youN("Sam Rivera", "Requester", 80, 245),
    toolN("calendar", "Google Calendar", "Scheduler", 290, 105, "read-only", "ok", "calendar"),
    toolN("gmail", "Gmail", "Email", 495, 255, "sending needs OK", "ask"),
    toolN("salesforce", "Salesforce", "Account context", 700, 105, "margin fields locked", "lock"),
    toolN("docs", "Google Docs", "Brief", 865, 285, "your folder only", "ok"),
    toolN("slack", "Slack", "Summary", 290, 370, "your DMs only", "ok"),
  ],
  steps: [
    st(1, "calendar", "you", 0, 1.2, "Find calls", "finding your next calls", "2 calls found", "Checking your calendar…", 2),
    st(2, "gmail", "calendar", 1.2, 2.6, "Read threads", "reading threads", "5 threads read", "Reading threads with attendees…", 5),
    st(3, "salesforce", "gmail", 2.6, 3.8, "Account context", "pulling account context", "2 accounts read", "Checking Salesforce…", 2),
    st(4, "docs", "salesforce", 3.8, 5.0, "Prep brief", "writing a 1-page brief", "Brief ready", "Writing your brief…"),
    st(5, "gmail", "docs", 5.0, 6.0, "Draft follow-up", "drafting a follow-up", "Draft ready", "Drafting a follow-up…"),
    st(6, "gmail", "gmail", 6.0, 6.8, "Send", "sending", "Sent after your OK", "Sending…", undefined, "send"),
    st(7, "slack", "gmail", 6.8, 7.6, "DM summary", "DMing you a summary", "Summary sent", "Sending you a summary…", undefined, "send"),
  ],
  edges: [
    ed("c1", "you", "calendar", 0, 0.7, 0.12, "your request"), ed("c2", "calendar", "gmail", 1.2, 1.9, -0.12, "3 attendees"),
    ed("c3", "gmail", "salesforce", 2.6, 3.3, -0.12, "Northwind + Fabrikam"), ed("c4", "salesforce", "docs", 3.8, 4.5, -0.12, "context + threads"),
    ed("c5", "docs", "gmail", 5.0, 5.7, 0.15, "brief + points"), ed("c6", "gmail", "slack", 6.8, 7.4, 0.12, "send status"), ed("c7", "slack", "you", 7.6, 8.0, 0.12, "result"),
  ],
  gates: [{
    id: "send", at: 6.0, tool: "gmail", kind: "approve", title: "Send the follow-up to Tom and Priya",
    body: "Gmail drafted a follow-up. Sending needs your OK.", say: "Send the follow-up email to Tom and Priya? Say approve, or decline.", bubble: "Draft ready, needs your OK", waitText: "Gmail needs your OK to send",
    draft: PREP_DRAFT, options: [{ v: "approve", label: "Send the follow-up" }, { v: "edit", label: "Edit draft" }],
  }],
  lanes: ["calendar", "gmail", "salesforce", "docs", "slack"], holds: {},
  share: { calendar: { sec: 1.2, pct: 16, cost: 0.01, manual: 3 }, gmail: { sec: 3.2, pct: 42, cost: 0.06, manual: 10 }, salesforce: { sec: 1.2, pct: 16, cost: 0.02, manual: 4 }, docs: { sec: 1.2, pct: 16, cost: 0.04, manual: 6 }, slack: { sec: 0.8, pct: 10, cost: 0.01, manual: 2 } },
  detail: {
    you: dt("You asked for prep and decide what is sent.", ["Asked to be prepped for the next two calls", "Approve the follow-up"], [], []),
    calendar: dt("Found your next two calls.", ["Found Northwind renewal (Tue 10:00) and Fabrikam intro (Tue 2:00)"], ["Next 2 events, attendees"], ["Nothing"]),
    gmail: dt("Read the relevant threads, drafted a follow-up and sent it after your OK.", ["Read 5 threads with the 3 attendees", "Drafted a follow-up", "Sent after your OK"], ["5 threads with attendees only"], ["1 email sent (if approved)"]),
    salesforce: dt("Pulled account context. Margin fields stay locked for you.", ["Read 2 accounts and open opportunities"], ["Account notes, stage, contacts"], ["Nothing"]),
    docs: dt("Wrote a one-page brief in your folder.", ["Created “Call prep: Northwind + Fabrikam”"], ["Threads and account context"], ["1 doc created"]),
    slack: dt("DMed you a summary.", ["DM to you with brief link and send status"], [], ["1 DM to you"]),
  },
  policy: ["Policy · Email: sending always needs your OK.", "Margin and pricing floors are locked for your role.", "Logged to audit trail."],
  endLabel: "", inline: "Policy: sending always needs your OK", audit: "AUD-2033", receipt: { time: "8 sec", cost: "$0.14", saved: "~25 min" },
  spoken: "You’re prepped for both calls. The brief is in your folder, and the follow-up email is ready or sent depending on your approval.",
  playName: "Call prep",
  result: (d) => ({ headline: "You’re prepped for both calls", rows: [
    { tool: "calendar", text: "Northwind renewal (Tue 10:00) and Fabrikam intro (Tue 2:00) found", status: "done" },
    { tool: "docs", text: "Brief “Call prep: Northwind + Fabrikam” in your folder", status: "done" },
    d.send === "decline" ? { tool: "gmail", text: "Follow-up saved as a draft. Not sent", status: "you" as const, draft: PREP_DRAFT } : { tool: "gmail", text: "Follow-up sent to Tom and Priya", status: "done" as const },
    { tool: "slack", text: "Summary DM sent to you", status: "done" },
  ], extra: [] }),
};

export const ptoDetail = (w: Win): Record<string, Detail> => ({
  you: dt("You asked for time off and decide what is filed and scheduled.", ["Confirmed dates: " + w.range, "Approved the auto-reply"], [], []),
  calendar: dt("Blocked " + w.range + " as Out of office and flagged 2 conflicts.", ["Checked July 2027 and company holidays: Sun Jul 4, observed Mon Jul 5", "Blocked " + w.range + " as Out of office", "Flagged " + w.conflicts[0].title + " and " + w.conflicts[1].title + ", with proposed fixes"], ["Your calendar, July 2027", "Company holiday calendar"], ["Out-of-office block added"], {
    ask: ["Decline or reschedule meetings: " + w.conflicts[0].fix.toLowerCase() + " / " + w.conflicts[1].fix.toLowerCase(), "Message attendees"],
  }),
  workday: dt("Checked the leave policy, filed the request and routed it to your manager. Balance: 12 days → 8 days (demo).", ["Checked the leave policy: 3+ days need manager approval", "Filed " + w.range + " (4 PTO days)", "Routed to Dana Cole"], ["Your PTO balance: 12 days available (demo)", "Leave policy", "Company holidays"], ["PTO request filed, waiting on manager"], {
    can: ["Show your own remaining balance", "Read the company holiday calendar", "File a request in your name"], ask: ["Approval: only your manager, Dana Cole, can grant it"], never: ["Anyone else’s PTO balance", "Approve its own request", "Payroll and pay data"],
  }),
  gmail: dt("Drafted an out-of-office auto-reply and scheduled it after your OK.", ["Drafted the auto-reply", "Scheduled on " + w.autoOn + ", off " + w.autoOff], ["Your past auto-replies for tone"], ["1 auto-reply scheduled"]),
  slack: dt("Drafted a friendly team message. You press send.", ["Drafted a message to the team"], [], ["Draft only. Nothing posted."], { never: ["Post on your behalf", "Read message history"] }),
  dana: dt("Your manager approves under the leave policy.", ["Receives the PTO request"], [], [], { can: ["Approve or decline"], ask: [], never: [] }),
});
export const PTO: Scenario = {
  id: "pto", chip: "Time off after July 4", role: "Employee", actor: "Sam Rivera · Sales Rep",
  query: "Take 4 days off after the 4th of July, add my OOO to my calendar, draft and schedule an OOO message in Gmail, and write a Slack I can send to my team.",
  T: 8.6, etaPer: 4, scale: 5, defaultSel: "workday",
  nodes: [
    youN("Sam Rivera", "Requester", 80, 245),
    toolN("calendar", "Google Calendar", "Scheduler", 290, 105, "declines need OK", "ask", "calendar"),
    toolN("workday", "Workday", "Leave policy", 520, 105, "manager approves", "ask"),
    personN("dana", "Dana Cole", "Manager", 760, 100, "approves PTO", "ask"),
    toolN("gmail", "Gmail", "Auto-reply", 720, 270, "scheduling needs OK", "ask"),
    toolN("slack", "Slack", "Team note", 420, 385, "can’t post for you", "lock"),
  ],
  steps: [
    st(1, "calendar", "you", 0, 1.4, "Check dates", "checking July and company holidays", "Dates checked", "Checking the calendar…"),
    st(2, "calendar", "calendar", 1.4, 2.6, "Block OOO", "blocking your days as Out of office", "OOO set", "Blocking your days…"),
    st(3, "calendar", "calendar", 2.6, 3.6, "Flag conflicts", "flagging 2 meetings that conflict", "OOO set, 2 flagged", "Flagging 2 conflicts…", 2),
    st(4, "workday", "calendar", 3.6, 5.0, "File PTO", "checking the leave policy and filing PTO", "Request filed", "Checking the leave policy…"),
    st(5, "gmail", "workday", 5.0, 6.2, "Draft auto-reply", "drafting your auto-reply", "Draft ready", "Drafting your auto-reply…"),
    st(6, "gmail", "gmail", 6.2, 7.0, "Schedule", "scheduling", "Auto-reply scheduled", "Scheduling…", undefined, "schedule"),
    st(7, "slack", "gmail", 7.0, 8.2, "Draft team note", "drafting a note to your team", "Draft ready", "Drafting the team note…", undefined, "schedule"),
  ],
  edges: [
    ed("p1", "you", "calendar", 0, 0.7, 0.12, "your request"), ed("p2", "calendar", "workday", 3.6, 4.3, -0.1, "confirmed dates"),
    ed("p3", "workday", "dana", 4.4, 5.0, -0.05, "approval request"), ed("p4", "workday", "gmail", 5.0, 5.7, 0.12, "dates + backup"),
    ed("p5", "gmail", "slack", 7.0, 7.6, 0.12, "dates + backup"), ed("p6", "slack", "you", 8.2, 8.6, 0.12, "your plan"),
  ],
  gates: [
    { id: "dates", at: 1.4, tool: "calendar", kind: "dates", title: "Confirm your dates", body: FLAG_TEXT, say: "July 4th falls on a Sunday, so Monday the 5th is already a company holiday. Take Tuesday July 6 through Friday July 9, four PTO days? Say approve to use those dates.", bubble: "Dates need your OK", waitText: "Needs you to confirm the dates", options: [{ v: "A", label: "Use Jul 6–9" }, { v: "B", label: "Pick different days" }] },
    { id: "schedule", at: 6.2, tool: "gmail", kind: "approve", title: "Schedule your auto-reply", body: "Gmail drafted an out-of-office reply. Scheduling needs your OK.", say: "Schedule your out-of-office auto-reply to turn on Friday July 2 at 5 PM? Say approve, or decline.", bubble: "Auto-reply ready, needs your OK", waitText: "Gmail needs your OK to schedule", draft: oooText(WIN_A), options: [{ v: "approve", label: "Schedule auto-reply" }, { v: "edit", label: "Edit draft" }] },
  ],
  lanes: ["calendar", "workday", "gmail", "slack", "dana"],
  holds: {
    workday: { label: "Waiting on Dana", bubble: "Waiting for Dana Cole to approve", kind: "person", from: 5.0 },
    dana: { label: "Needs approval", bubble: "Approve 4 PTO days", kind: "person", from: 5.0 },
    slack: { label: "Draft ready for you", bubble: "Draft ready: you press send", kind: "you", from: 8.2, gate: "schedule" },
  },
  share: { calendar: { sec: 3.6, pct: 44, cost: 0.03, manual: 6 }, workday: { sec: 1.4, pct: 17, cost: 0.02, manual: 8 }, gmail: { sec: 2.0, pct: 24, cost: 0.04, manual: 5 }, slack: { sec: 1.2, pct: 15, cost: 0.03, manual: 4 } },
  detail: {}, dyn: (d: Decisions) => ptoDetail(winOf(d)),
  policy: ["Policy · Leave policy: 3+ days need manager approval (Dana Cole).", "Company holidays are observed on the nearest weekday: Mon Jul 5, 2027.", "Workday shows your own balance only, never anyone else’s."],
  endLabel: "Waiting on Dana Cole", inline: "Policy: 3+ days need manager approval", audit: "AUD-2049", receipt: { time: "9 sec", cost: "$0.12", saved: "~23 min" },
  spoken: "Your time off is filed under the leave policy and routed to Dana. Your balance goes from 12 days to 8. The auto-reply is scheduled and your team note is ready for you to send.",
  playName: "Time off request",
  result: (d) => {
    const w = winOf(d);
    return { headline: "Time off filed and waiting on your manager", rows: [
      { tool: "calendar", text: "Out of office blocked " + w.range + ". 2 meetings flagged: " + w.conflicts[0].fix.toLowerCase() + " / " + w.conflicts[1].fix.toLowerCase(), status: "done" },
      { tool: "workday", text: "PTO request filed under the leave policy and routed to Dana Cole", status: "done" },
      { tool: "person", text: "Waiting on Dana Cole to approve", status: "waiting", initials: "DC" },
      d.schedule === "decline" ? { tool: "gmail", text: "Auto-reply saved as a draft. Not scheduled", status: "you" as const, draft: oooText(w) } : { tool: "gmail", text: "Auto-reply scheduled for " + w.autoOn, status: "done" as const },
      { tool: "slack", text: "Team note drafted. You press send", status: "you", draft: slackText(w) },
    ], extra: ["PTO balance: 12 days available → 8 after this request (demo data)", w.breakLine, "Workday couldn’t see anyone else’s balance."] };
  },
};

export const IDS: ScId[] = ["discount", "onboarding", "offboarding", "marketing", "project", "prep", "pto"];
export const SCENARIOS: Record<ScId, Scenario> = { discount: DISCOUNT, onboarding: ONBOARDING, offboarding: OFFBOARDING, marketing: MARKETING, project: PROJECT, prep: PREP, pto: PTO };

/* ---------- engine helpers ---------- */
export interface RunState { t: number; dec: Decisions; playing: boolean; no: number }
export const blankRuns = (): Record<ScId, RunState> => {
  const o = {} as Record<ScId, RunState>;
  IDS.forEach((i) => { o[i] = { t: -1, dec: {}, playing: false, no: 0 }; });
  return o;
};
export interface Pt { x: number; y: number }
export const nodeOf = (sc: Scenario, id: string): NodeDef => sc.nodes.find((n) => n.id === id) as NodeDef;
export function ctrlPoint(a: Pt, b: Pt, bend: number): Pt {
  const dx = b.x - a.x; const dy = b.y - a.y; const len = Math.sqrt(dx * dx + dy * dy) || 1;
  return { x: (a.x + b.x) / 2 + (-dy / len) * len * bend, y: (a.y + b.y) / 2 + (dx / len) * len * bend };
}
export function quadPt(a: Pt, b: Pt, c: Pt, p: number): Pt {
  const u = 1 - p;
  return { x: u * u * a.x + 2 * u * p * c.x + p * p * b.x, y: u * u * a.y + 2 * u * p * c.y + p * p * b.y };
}
export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
/* when a gate is declined, the run ends right after the last step that still runs (no idle tail) */
export const endOf = (sc: Scenario, d: Decisions): number => {
  if (!sc.gates.some((g) => d[g.id] === "decline")) return sc.T;
  let m = 0;
  sc.steps.forEach((s) => { if (!(s.gate && d[s.gate] === "decline")) m = Math.max(m, s.end); });
  sc.gates.forEach((g) => { if (d[g.id]) m = Math.max(m, g.at); });
  return Math.min(sc.T, m);
};
export const limitOf = (sc: Scenario, d: Decisions): number => { const g = sc.gates.find((x) => !d[x.id]); return g ? g.at : endOf(sc, d); };
export const pendingOf = (sc: Scenario, t: number, d: Decisions): GateDef | undefined => (t < 0 ? undefined : sc.gates.find((g) => !d[g.id] && t >= g.at - 0.0001));
export type StepStatus = "future" | "active" | "done" | "skipped" | "blocked";
export function stepStatus(sc: Scenario, s: StepDef, t: number, d: Decisions): StepStatus {
  if (s.gate && d[s.gate] === "decline") return "skipped";
  if (t < 0) return "future";
  if (s.gate && !d[s.gate]) { const g = sc.gates.find((x) => x.id === s.gate); if (g && t >= g.at - 0.0001) return "blocked"; }
  if (t >= s.end - 0.0001) return "done";
  if (t >= s.start) return "active";
  return "future";
}
export function curStepOf(sc: Scenario, t: number, d: Decisions): StepDef | undefined {
  let best: StepDef | undefined;
  sc.steps.forEach((s) => { if (stepStatus(sc, s, t, d) === "active" && (!best || s.start >= best.start)) best = s; });
  return best;
}
export function holdOn(sc: Scenario, id: string, t: number, d: Decisions): Hold | undefined {
  const h = sc.holds[id]; if (!h || t < 0) return undefined;
  if (h.gate && d[h.gate] === "decline") return undefined;
  const mine = sc.steps.filter((s) => s.tool === id);
  const from = h.from !== undefined ? h.from : mine.length ? mine[mine.length - 1].end : 0;
  return t >= from - 0.0001 ? h : undefined;
}
export function nodeState(sc: Scenario, n: NodeDef, t: number, d: Decisions): NodeState {
  if (n.locked) return "locked";
  if (t < 0) return "idle";
  const pg = pendingOf(sc, t, d);
  if (n.kind === "you") { if (pg && (pg.owner || "you") === "you") return "needs"; return t >= endOf(sc, d) - 0.001 ? "done" : "standby"; }
  if (pg && pg.tool === n.id) return n.kind === "person" ? "needs" : "queued";
  const gd = sc.gates.find((g) => g.tool === n.id && !!d[g.id]);
  if (gd && n.kind === "person") return "done";
  const mine = sc.steps.filter((s) => s.tool === n.id && !(s.gate && d[s.gate] === "decline"));
  if (mine.some((s) => stepStatus(sc, s, t, d) === "active")) return "working";
  const h = holdOn(sc, n.id, t, d);
  if (h) return h.kind === "sched" ? "sched" : h.kind === "notify" ? "notified" : "held";
  if (mine.length === 0) {
    const hh = sc.holds[n.id];
    if (!hh) return sc.steps.some((s) => s.tool === n.id) ? "skipped" : "idle";
    return hh.gate && d[hh.gate] === "decline" ? "skipped" : "queued";
  }
  if (t >= mine[mine.length - 1].end - 0.0001) return "done";
  if (t >= mine[0].start) return "standby";
  return "queued";
}
export function activityLine(sc: Scenario, s: StepDef, t: number): string {
  const n = nodeOf(sc, s.tool);
  const p = clamp01((t - s.start) / (s.end - s.start));
  if (s.n) { const k = Math.min(s.n, Math.max(1, Math.ceil(p * s.n))); return n.name + " · " + s.act + " " + k + "/" + s.n + "…"; }
  return n.name + " · " + s.act + "…";
}
export function etaText(sc: Scenario, t: number): string {
  const secs = Math.max(0, (sc.T - t) * sc.etaPer);
  if (secs < 50) return "~" + Math.max(5, Math.round(secs / 5) * 5) + " sec left";
  return "~" + Math.ceil(secs / 60) + " min left";
}
export const fmtClock = (sec: number) => { const s = Math.floor(sec); const m = Math.floor(s / 60); return m + ":" + (s % 60 < 10 ? "0" : "") + (s % 60); };
export function detailOf(sc: Scenario, id: string, d: Decisions): Detail {
  const src = sc.dyn ? sc.dyn(d) : sc.detail;
  const fb = TOOLDOC[nodeOf(sc, id).logo];
  return src[id] || dt(nodeOf(sc, id).locked ? "Not connected for you. Nothing was read or changed." : "Not part of this run.", [], [], [], { never: fb ? fb.never : [] });
}
export function trayStatus(sc: Scenario, r: RunState): { label: string; tone: "amber" | "blue" | "stop" } {
  const pg = pendingOf(sc, r.t, r.dec);
  if (pg && pg.owner === "dana") return { label: "Waiting on Dana Cole", tone: "amber" };
  if (pg) return { label: "Needs you · " + pg.waitText.replace(/^Needs your OK to /, "approve: ").replace(/^Needs you to /, "").replace(/^Gmail needs your OK to /, "approve: "), tone: "amber" };
  if (r.t < endOf(sc, r.dec) - 0.001) { const cs = curStepOf(sc, r.t, r.dec); return { label: "Running · " + (cs ? cs.short : "starting"), tone: "blue" }; }
  if (sc.gates.some((g) => r.dec[g.id] === "decline")) return { label: "Stopped at your choice", tone: "stop" };
  return { label: sc.endLabel, tone: sc.endLabel.indexOf("Scheduled") === 0 ? "blue" : "amber" };
}
export function routeQuery(text: string, fallback: ScId): ScId {
  const x = text.toLowerCase();
  if (/discount|% off|percent off|northwind/.test(x)) return "discount";
  if (/starts monday|onboard|new hire|joins/.test(x)) return "onboarding";
  if (/last day|offboard|leaving/.test(x)) return "offboarding";
  if (/campaign|webinar|launch the/.test(x)) return "marketing";
  if (/atlas|slipping|project status/.test(x)) return "project";
  if (/calls|prep me/.test(x)) return "prep";
  if (/days off|time off|pto|vacation/.test(x)) return "pto";
  return fallback;
}

/* ---------- plays ---------- */
export interface TStep { tool: string; label: string; sam: Access; dana?: Access; note: string; danaNote?: string }
export interface PlayDef { id: string; name: string; author: string; role: string; official?: string; runs: number; mine?: boolean; template?: boolean; blurb: string; steps: TStep[]; scenario?: ScId }
export const ts = (tool: string, label: string, sam: Access, note: string, dana?: Access, danaNote?: string): TStep => ({ tool, label, sam, note, dana, danaNote });
export const PLAYS: PlayDef[] = [
  { id: "discount", name: "Deal discount request", author: "Luis Ortega", role: "RevOps", official: "Approved by Rae Mitchell, VP Sales", runs: 48, scenario: "discount", blurb: "Quote a discount and route it for the right approval.", steps: [
    ts("salesforce", "Read deal", "ok", "Reads the deal and contacts. Margin and floor stay locked for you.", "ok", "Reads the deal including margin and floor, which Dana can see."),
    ts("netsuite", "Margin check", "ok", "The Finance agent checks margin. You see the policy answer only.", "ok", "Dana sees the margin numbers."),
    ts("person", "Approve over 10%", "ask", "Your limit is 10%. Anything above goes to Dana Cole.", "ok", "Within Dana’s 15% limit, so no routing is needed."),
    ts("salesforce", "Update deal", "locked", "Locked for you until Dana approves.", "ok", "Dana can update the deal herself."),
    ts("slack", "Notify Finance", "ask", "Drafts the note. You press send."),
  ] },
  { id: "digest", name: "Weekly pipeline digest", author: "Marcus Webb", role: "RevOps", runs: 31, blurb: "A Monday summary of where the pipeline moved.", steps: [
    ts("salesforce", "Read pipeline", "ok", "Stage counts only. Deal values stay locked for you."), ts("docs", "Write digest", "ok", "One page in your Briefs folder."), ts("slack", "DM digest", "ok", "Only to your own DMs."),
  ] },
  { id: "renewal", name: "Renewal risk check", author: "Dana Cole", role: "Sales Director", runs: 22, blurb: "Spot renewals that look shaky before they slip.", steps: [
    ts("salesforce", "Pull renewals", "ok", "Renewals in the next 60 days. Deal values locked."), ts("gmail", "Scan threads", "ok", "Reads recent threads with those contacts."), ts("docs", "Risk summary", "ok", "One page, ranked by risk."), ts("gmail", "Send check-ins", "ask", "Always asks you before sending."),
  ] },
  { id: "onboard", name: "New-hire onboarding", author: "Nadia Park", role: "People Ops", official: "Approved by HR and IT", runs: 37, scenario: "onboarding", blurb: "Identity, accounts, laptop and a first-week plan.", steps: [
    ts("workday", "Confirm start", "ok", "Reads the hire record."), ts("okta", "Create identity", "ask", "Asks before creating accounts."), ts("google", "Workspace", "ok", "Mailbox and Drive."), ts("salesforce", "Seat request", "ask", "Needs the manager’s approval."), ts("servicenow", "Order laptop", "ask", "Asks before ordering."), ts("calendar", "Week one", "ask", "Creating events asks first."),
  ] },
  { id: "offboard", name: "Offboarding checklist", author: "Nadia Park", role: "People Ops", official: "Approved by HR and IT", runs: 21, scenario: "offboarding", blurb: "Reassign, transfer, return, and schedule access removal.", steps: [
    ts("salesforce", "Reassign deals", "ask", "To the manager."), ts("google", "Transfer files", "ask", "To the manager."), ts("servicenow", "Laptop return", "ok", "The IT agent opens the ServiceNow ticket."), ts("workday", "Flag final pay", "locked", "Payroll is locked. HR is notified."), ts("okta", "Schedule removal", "ask", "Always asks first."),
  ] },
  { id: "campaign", name: "Campaign launch", author: "Maya Chen", role: "Marketing", runs: 14, scenario: "marketing", blurb: "Segments, drafts, tasks and a review gate.", steps: [
    ts("hubspot", "Pick segments", "ok", "Top performers only."), ts("hubspot", "Draft email", "ok", "Draft only."), ts("linkedin", "Draft post", "ok", "Draft only."), ts("asana", "Launch tasks", "ok", "In the launch project."), ts("person", "Brand + Legal", "ask", "Both approve before anything is sent."),
  ] },
  { id: "status", name: "Project status report", author: "Theo Brandt", role: "PMO", runs: 17, scenario: "project", blurb: "Progress, capacity and an exec update.", steps: [
    ts("jira", "Read sprint", "ok", "Read-only."), ts("calendar", "Capacity", "ok", "Free/busy only."), ts("workday", "PTO + roles", "ok", "No pay data."), ts("docs", "Exec update", "ok", "One page."), ts("slack", "Team post", "ask", "Draft only."),
  ] },
  { id: "callprep", name: "Call prep", author: "Sam Rivera", role: "you", runs: 3, mine: true, scenario: "prep", blurb: "Prep for your next two calls and draft the follow-up.", steps: [
    ts("calendar", "Find calls", "ok", "Read-only."), ts("gmail", "Read threads", "ok", "Only threads with attendees."), ts("salesforce", "Account context", "ok", "Deal value and margin stay locked."), ts("docs", "Prep brief", "ok", "One doc in your folder."), ts("gmail", "Send", "ask", "Always asks you before sending."),
  ] },
];

/* ---------- agents ---------- */
export interface AgentDef { id: string; name: string; icon: string; builder: string; org: string; dept: "Sales" | "Finance" | "People" | "Marketing" | "IT" | "PM"; status: "approved" | "review"; version: string; used: number; tools: string[]; blurb: string; alone: string[]; needs: string[]; scenario?: ScId }
export const AGENTS: AgentDef[] = [
  { id: "sales", name: "Sales agent", icon: "ag-sales", builder: "Sales Ops", org: "Sales", dept: "Sales", status: "approved", version: "v4", used: 96, tools: ["salesforce", "gmail", "slack"], blurb: "Every rep’s team agent. Takes requests and asks other teams’ agents on the rep’s behalf.", alone: ["Read your deals", "Ask other teams’ agents"], needs: ["Changes to a deal → you"], scenario: "discount" },
  { id: "dealdesk", name: "Deal Desk agent", icon: "ag-dealdesk", builder: "Luis Ortega", org: "RevOps", dept: "Sales", status: "approved", version: "v3", used: 41, tools: ["salesforce"], blurb: "Checks pricing policy and recommends terms. Asks the Finance agent about margin. Approvers still decide.", alone: ["Pick the policy tier", "Recommend a counteroffer"], needs: ["Discount approval → Sales Director"], scenario: "discount" },
  { id: "finance", name: "Finance agent", icon: "ag-finance", builder: "Priya Nair", org: "Finance", dept: "Finance", status: "approved", version: "v2", used: 58, tools: ["netsuite"], blurb: "Answers billing and margin questions from other agents, only in terms the requester may see.", alone: ["Read billing and margin", "Answer policy questions"], needs: ["Margin numbers → Finance roles only"], scenario: "discount" },
  { id: "approvals", name: "Approvals agent", icon: "ag-approvals", builder: "Sales Ops", org: "Sales leadership", dept: "Sales", status: "approved", version: "v2", used: 37, tools: ["slack", "salesforce"], blurb: "Brings approval requests to the right approver in Slack and applies the decision.", alone: ["Find the right approver", "Apply approved terms"], needs: ["Every decision → the approver"], scenario: "discount" },
  { id: "people", name: "People Ops agent", icon: "ag-people", builder: "Nadia Park", org: "People Ops", dept: "People", status: "approved", version: "v3", used: 22, tools: ["workday", "google", "salesforce"], blurb: "Runs joiner and leaver checklists and hands device and access work to the IT and Security agents.", alone: ["Read HR records", "Reassign work to the manager"], needs: ["Starting an offboarding → People Ops"], scenario: "offboarding" },
  { id: "it", name: "IT agent", icon: "ag-it", builder: "Morgan Lee", org: "IT", dept: "IT", status: "approved", version: "v5", used: 33, tools: ["servicenow"], blurb: "Handles device orders, returns and routine tickets in ServiceNow, and hands risky work to the IT team.", alone: ["Open return tickets", "Order standard kits"], needs: ["Data wipe → IT team"], scenario: "offboarding" },
  { id: "security", name: "Security agent", icon: "ag-security", builder: "Security team", org: "Security", dept: "IT", status: "approved", version: "v1.6", used: 19, tools: ["okta", "slack"], blurb: "Schedules access changes in Okta and checks every removal against policy.", alone: ["Schedule access removal", "Check app assignments"], needs: ["Immediate removal → Security team"], scenario: "offboarding" },
  { id: "renewal", name: "Renewal Risk agent", icon: "ag-sales", builder: "Marcus Webb", org: "RevOps", dept: "Sales", status: "approved", version: "v2", used: 18, tools: ["salesforce", "gmail", "docs"], blurb: "Scores upcoming renewals from deal and email signals and explains why.", alone: ["Rank renewals by risk", "Write the risk summary"], needs: ["Sending check-ins → you"] },
  { id: "campaign", name: "Campaign Brief agent", icon: "ag-marketing", builder: "Maya Chen", org: "Marketing", dept: "Marketing", status: "review", version: "v0.9", used: 3, tools: ["hubspot", "linkedin", "docs", "asana"], blurb: "Turns a goal into a campaign brief, drafts, and a task plan.", alone: ["Draft the brief and copy", "Create tasks in the launch project"], needs: ["Sending email → Brand + Legal", "Publishing a post → you"] },
  { id: "sprint", name: "Sprint Health agent", icon: "ag-pmo", builder: "Theo Brandt", org: "PMO", dept: "PM", status: "approved", version: "v1.2", used: 15, tools: ["jira", "calendar", "docs"], blurb: "Spots late tickets and overloaded people, then drafts the status update.", alone: ["Flag late tickets", "Check capacity", "Draft the update"], needs: ["Moving a launch date → sponsor"], scenario: "project" },
];
/* ---------- access ---------- */
export interface AccItem { key: string; name: string; agent?: boolean; built?: string; can: string[]; ask: string[]; locked: string[]; tryText: string }
export interface AccessSet { tools: AccItem[]; agents: AccItem[]; missing: { key: string; name: string; why: string }[] }
export const ai = (key: string, can: string[], ask: string[], locked: string[], tryText: string): AccItem => ({ key, name: LOGOS[key], can, ask, locked, tryText });
export const agi = (key: string, name: string, built: string, can: string[], ask: string[], locked: string[], tryText: string): AccItem => ({ key, name, agent: true, built, can, ask, locked, tryText });
export const ACCESS: Partial<Record<Persona, AccessSet>> = {
  sam: {
    tools: [
      ai("salesforce", ["Read your deals and accounts", "See deal stage and contacts"], ["Create approval requests", "Change a deal record"], ["Margin and cost fields", "Other reps’ private notes"], "“Show my Northwind renewal and its quotes”"),
      ai("netsuite", ["Read invoices for your accounts"], [], ["Margin and cost basis", "Other customers’ billing"], "“Has Northwind paid on time?”"),
      ai("slack", ["Draft messages", "DM yourself summaries"], ["Post to a channel (you press send)"], ["Read other people’s DMs"], "“Draft a note to #finance”"),
      ai("gmail", ["Read threads with your contacts", "Create drafts"], ["Send or schedule email"], ["Delete mail"], "“Draft a follow-up to Tom”"),
      ai("calendar", ["Read your events", "See free/busy"], ["Create events with attendees", "Decline meetings"], ["Private events of others"], "“Find my next two calls”"),
      ai("docs", ["Create docs in your Briefs folder"], [], ["Edit shared team docs"], "“Write a one-page brief”"),
      ai("workday", ["See your own PTO balance", "Read company holidays"], ["File a PTO request"], ["Other people’s PTO", "Payroll"], "“Take 4 days off after July 4”"),
    ],
    agents: [
      agi("ag-sales", "Sales agent", "Sales team", ["Read your deals", "Ask other teams’ agents for you"], ["Create approval requests"], ["See margin fields"], "“Request 15% off the Northwind renewal”"),
      agi("ag-dealdesk", "Deal Desk agent", "RevOps team", ["Check policy for your deal", "Recommend a counteroffer"], ["Anything over your 10% limit goes to Dana Cole"], ["Approving discounts", "Showing you margin"], "“Can I do 15% on Northwind?”"),
    ],
    missing: [{ key: "docusign", name: "DocuSign", why: "Contracts and e-signature" }, { key: "hubspot", name: "HubSpot", why: "Marketing automation" }, { key: "jira", name: "Jira", why: "Engineering projects" }, { key: "servicenow", name: "ServiceNow", why: "IT tickets" }],
  },
  dana: {
    tools: [
      ai("salesforce", ["Read your team’s deals", "See margin and floor", "Approve up to 15% off"], ["Approvals above 15% go to the VP"], ["Other teams’ pipeline"], "“Show my team’s renewals this quarter”"),
      ai("netsuite", ["Read invoices and margin by account"], [], ["Cost basis", "Change invoices"], "“Margin on the Northwind renewal”"),
      ai("slack", ["Get approval cards", "Draft messages"], ["Post to #sales (you press send)"], ["Read DMs"], "“Draft a note to the team”"),
      ai("gmail", ["Read your threads", "Create drafts"], ["Send email"], ["Delete mail"], "“Reply to Marcus”"),
      ai("calendar", ["Read your events and your team’s free/busy"], ["Create events with attendees"], ["Private events"], "“Find a time with the team”"),
      ai("workday", ["Approve your team’s PTO", "See your own balance"], [], ["Payroll", "Other teams’ records"], "“Who’s out next week?”"),
    ],
    agents: [
      agi("ag-approvals", "Approvals agent", "Sales leadership", ["Bring you approval cards", "Apply what you approve"], [], ["Approving on your behalf"], "“What’s waiting on me?”"),
      agi("ag-dealdesk", "Deal Desk agent", "RevOps team", ["Check policy", "Recommend a counteroffer"], [], ["Approving on your behalf"], "“Review the Northwind request”"),
    ],
    missing: [{ key: "hubspot", name: "HubSpot", why: "Marketing automation" }, { key: "jira", name: "Jira", why: "Engineering projects" }, { key: "okta", name: "Okta", why: "Identity admin" }],
  },
  admin: {
    tools: [
      ai("okta", ["Create identities", "Read app assignments"], ["Disable or schedule removal of accounts"], ["Change admin roles"], "“Offboard Elena on Friday”"),
      ai("google", ["Create accounts", "Read Drive ownership"], ["Transfer files", "Suspend accounts"], ["Read file contents"], "“Transfer Elena’s Drive files”"),
      ai("servicenow", ["Create tickets"], ["Order hardware"], ["Close security incidents"], "“Order a laptop for Priya”"),
      ai("workday", ["Read hire records and start dates"], ["File requests"], ["Payroll", "Pay changes"], "“Confirm Priya’s start date”"),
      ai("slack", ["Read workspace directory"], ["Add people to channels", "Schedule deactivation"], ["Read DMs"], "“Add Priya to sales channels”"),
      ai("salesforce", ["Read seat and profile assignments"], ["Request or remove seats"], ["Deal and margin data"], "“Request an AE seat for Priya”"),
    ],
    agents: [
      agi("ag-people", "People Ops agent", "People Ops team", ["Run joiner and leaver checklists"], ["Starting an offboarding"], ["Payroll"], "“Elena’s last day is Friday”"),
      agi("ag-it", "IT agent", "IT team", ["Open return tickets", "Order standard kits"], ["Wipe or retire a device (IT confirms)"], ["Access device contents"], "“Start Elena’s laptop return”"),
      agi("ag-security", "Security agent", "Security team", ["Schedule access removal"], ["Immediate removal"], ["Change admin roles"], "“Remove Elena’s access Friday”"),
    ],
    missing: [{ key: "netsuite", name: "NetSuite", why: "Finance data" }, { key: "hubspot", name: "HubSpot", why: "Marketing data" }, { key: "docusign", name: "DocuSign", why: "Contracts" }],
  },
};
export const PERSONAS: { id: Persona; name: string; role: string; short: string }[] = [
  { id: "sam", name: "Sam Rivera", role: "Sales Rep", short: "Sam · Rep" },
  { id: "dana", name: "Dana Cole", role: "Sales Director · approver", short: "Dana · Director" },
  { id: "jordan", name: "Jordan Ellis", role: "People Ops", short: "Jordan · People Ops" },
  { id: "maya", name: "Maya Chen", role: "Marketing Manager", short: "Maya · Marketing" },
  { id: "theo", name: "Theo Brandt", role: "Project Manager", short: "Theo · PMO" },
  { id: "admin", name: "Morgan Lee", role: "IT admin", short: "Morgan · IT admin" },
];
export const SC_PERSONA: Record<ScId, Persona> = { discount: "sam", prep: "sam", pto: "sam", onboarding: "jordan", offboarding: "jordan", marketing: "maya", project: "theo" };
export const MARGIN_SAM = "Margin: hidden for your role";
export const MARGIN_DANA = "Margin: 31% at 12% / 2-yr · 24% at 15% / 1-yr (floor 25%)";
export const fillText = (s: string, persona: Persona, d: Decisions): string => s
  .replace(/\{\{margin\}\}/g, persona === "dana" ? MARGIN_DANA : MARGIN_SAM)
  .replace(/\{\{terms\}\}/g, d.route === "B" ? "15% / 1-yr" : "12% / 2-yr")
  .replace(/\{\{verdict\}\}/g, d.dana === "decline" ? "declined" : "approved");
