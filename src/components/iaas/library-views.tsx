"use client";

import { useEffect, useRef, useState } from "react";

import { ACCESS, C, LOGOS, PERSONAS, SCENARIOS, type AccessSet, type ScId } from "@/data/world";
import { AgentBadge, Box, CheckIcon, DemoTag, LockIcon, Stack, Switch, Tabs, btnPrimary, btnQuiet, btnSmall, cardS, eyebrow } from "@/components/iaas/bits";
import { DEPT_PASTEL, Glyph, PASTELS } from "@/components/iaas/glyph";
import { useIaas } from "@/components/iaas/provider";

const DISC_APPS = ["google", "gmail", "calendar", "docs", "slack", "salesforce", "workday", "netsuite", "docusign", "servicenow", "jira", "hubspot", "linkedin", "asana"];
const OTHER_APPS = ["Zoom", "Box", "Figma", "Notion", "Expensify", "Greenhouse", "Zendesk", "Lattice"];
const STARTERS: Record<string, string[]> = {
  Sales: ["Deal discount request", "Weekly pipeline digest", "Renewal risk check"],
  Marketing: ["Campaign launch", "Webinar follow-up", "Brand + Legal review routing"],
  IT: ["Offboarding checklist", "New-hire onboarding", "Laptop return"],
  "People Ops": ["New-hire onboarding", "Offboarding checklist", "Time off request"],
  PM: ["Project status report", "Sprint health check", "Launch-date change"],
};

export function PlaysView() {
  const iaas = useIaas();
  const cards: { id: string; name: string; line: string; owner: string; scenario: ScId }[] = [
    { id: "onboard", name: "Onboard a new hire", line: "Identity, accounts, laptop and a first-week plan.", owner: "People Ops", scenario: "onboarding" },
    { id: "offboard", name: "Offboard an employee", line: "Reassign work, return devices and remove access on schedule.", owner: "People Ops", scenario: "offboarding" },
    { id: "campaign", name: "Launch a campaign", line: "Segments, drafts, tasks and a review before anything goes out.", owner: "Marketing", scenario: "marketing" },
  ];
  return (
    <div data-testid="plays-page" style={{ maxWidth: 1040, margin: "0 auto", display: "grid", gap: 34 }}>
      <div style={{ maxWidth: 640 }}>
        <h2 style={{ margin: 0, fontWeight: 600, fontSize: 30, letterSpacing: -0.6, lineHeight: 1.05 }}>Team plays</h2>
        <div style={{ fontSize: 15, color: C.ink2, marginTop: 10, lineHeight: 1.5 }}>
          A team play is a saved workflow your team runs again and again. Agents handle the tools, and you step in only for the decisions.
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 16 }}>
        {cards.map((card) => (
          <div key={card.id} style={{ ...cardS, padding: 24, display: "grid", gap: 10, alignContent: "start" }}>
            <b style={{ fontWeight: 600, fontSize: 17, letterSpacing: -0.2 }}>{card.name}</b>
            <div style={{ fontSize: 13.5, color: C.ink2, lineHeight: 1.45 }}>{card.line}</div>
            <div style={{ ...eyebrow, marginTop: 2 }}>{card.owner}</div>
            <div style={{ marginTop: 8 }}>
              <button type="button" style={btnPrimary} onClick={() => iaas.run(card.scenario)}>
                Run
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AgentsView() {
  const cards = [
    { id: "dealdesk", name: "Deal Desk agent", team: "RevOps", icon: "ag-dealdesk", line: "Checks pricing policy and recommends terms. Approvers still decide.", tools: ["salesforce"] },
    { id: "it", name: "IT agent", team: "IT", icon: "ag-it", line: "Handles device orders, returns and routine tickets, and hands risky work to the IT team.", tools: ["servicenow"] },
    { id: "people", name: "People Ops agent", team: "People Ops", icon: "ag-people", line: "Runs joiner and leaver checklists and hands device and access work to IT and Security.", tools: ["workday", "google", "salesforce"] },
  ];
  return (
    <div data-testid="agents-page" style={{ maxWidth: 1040, margin: "0 auto", display: "grid", gap: 34 }}>
      <div style={{ maxWidth: 640 }}>
        <h2 style={{ margin: 0, fontWeight: 600, fontSize: 30, letterSpacing: -0.6, lineHeight: 1.05 }}>Agent library</h2>
        <div style={{ fontSize: 15, color: C.ink2, marginTop: 10, lineHeight: 1.5 }}>
          Agents are teammates built by your company’s teams. Each one works its team’s tools, and only shares what you’re allowed to see.
        </div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 16 }}>
        {cards.map((card) => (
          <div key={card.id} style={{ ...cardS, padding: 24, display: "grid", gap: 10, alignContent: "start" }}>
            <Glyph k={card.icon} size={44} />
            <div style={{ marginTop: 4 }}>
              <b style={{ fontWeight: 600, fontSize: 17, letterSpacing: -0.2, display: "block" }}>{card.name}</b>
              <div style={{ ...eyebrow, marginTop: 6 }}>{card.team}</div>
            </div>
            <div style={{ fontSize: 13.5, color: C.ink2, lineHeight: 1.45 }}>{card.line}</div>
            <div style={{ marginTop: 8, paddingTop: 14, borderTop: `1px solid ${C.hair}` }}>
              <Stack keys={card.tools} size={30} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function InsightsView() {
  const iaas = useIaas();
  const usage: [string, string, number][] = [
    ["salesforce", "Salesforce", 1284],
    ["slack", "Slack", 1102],
    ["google", "Google Workspace", 964],
    ["workday", "Workday", 611],
    ["okta", "Okta", 538],
    ["jira", "Jira", 487],
    ["netsuite", "NetSuite", 402],
    ["hubspot", "HubSpot", 356],
    ["servicenow", "ServiceNow", 318],
    ["asana", "Asana", 261],
  ];
  const licenses: [string, string, string][] = [
    ["salesforce", "Salesforce: 14 seats with no direct logins in 90 days", "~$2,100/mo"],
    ["hubspot", "HubSpot: 6 seats now covered by IaaS runs", "~$540/mo"],
    ["asana", "Asana: 9 seats with no direct logins in 60 days", "~$220/mo"],
    ["jira", "Jira: 11 viewer seats unused in 90 days", "~$180/mo"],
  ];
  const waits: [string, number, string][] = [
    ["Legal review of claims", 340, "5 h 40 m"],
    ["Brand review", 190, "3 h 10 m"],
    ["Project sponsor date change", 125, "2 h 05 m"],
    ["Sales Director discount approval", 85, "1 h 25 m"],
    ["Manager PTO approval", 70, "1 h 10 m"],
    ["Manager access request", 52, "52 m"],
  ];
  const dept = [
    ["Sales", "452", "96 hrs", "$6,900"],
    ["Marketing", "168", "54 hrs", "$3,800"],
    ["IT", "236", "71 hrs", "$5,100"],
    ["People Ops", "204", "63 hrs", "$4,300"],
    ["Project management", "133", "38 hrs", "$2,700"],
    ["Finance", "91", "22 hrs", "$1,900"],
  ];
  const blocked = 37 + iaas.blockedExtra.length;
  const stats: [string, string][] = [
    ["1,284", "runs · last 30 days"],
    ["$0 realized", "license savings · ~$3,040/mo potential"],
    ["344 hrs", "estimated time saved · last 30 days"],
    [String(blocked), "blocked actions · last 30 days"],
  ];
  return (
    <div data-testid="insights-page" style={{ display: "grid", gap: 16 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <h2 style={{ margin: 0, fontSize: 22, letterSpacing: -0.3 }}>Insights</h2>
        <DemoTag>All numbers are demo data</DemoTag>
        <span style={{ fontSize: 13, color: C.ink2 }}>Signed in as Morgan Lee, IT admin · last 30 days</span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))", gap: 12 }}>
        {stats.map((metric) => (
          <div key={metric[1]} style={{ ...cardS, padding: "16px 18px", borderRadius: 16, background: "#fff" }}>
            <div style={{ fontSize: 24, fontWeight: 600, letterSpacing: -0.5 }}>{metric[0]}</div>
            <div style={{ fontSize: 12.5, color: C.ink2 }}>{metric[1]}</div>
          </div>
        ))}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(300px,1fr))", gap: 16 }}>
        <div style={{ ...cardS, padding: 20 }}>
          <div style={eyebrow}>Usage by tool</div>
          <div style={{ fontSize: 13, color: C.ink2, margin: "4px 0 10px" }}>Runs that called the tool, last 30 days. One run can count in several rows.</div>
          {usage.map((row) => (
            <div key={row[0]} style={{ display: "grid", gridTemplateColumns: "minmax(110px,170px) 1fr auto", gap: 10, alignItems: "center", padding: "6px 0" }}>
              <span style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13 }}>
                <Glyph k={row[0]} size={28} />
                {row[1]}
              </span>
              <span style={{ height: 8, background: C.hair2, borderRadius: 999, overflow: "hidden" }}>
                <span style={{ display: "block", height: "100%", width: `${(row[2] / 1284) * 100}%`, background: C.blue, borderRadius: 999 }} />
              </span>
              <span style={{ fontSize: 12.5, color: C.ink2 }}>{row[2].toLocaleString()}</span>
            </div>
          ))}
        </div>
        <div style={{ ...cardS, padding: 20 }}>
          <div style={eyebrow}>License savings</div>
          <div style={{ fontSize: 13, color: C.ink2, margin: "4px 0 10px" }}>Seats with no direct logins in 90 days. Check your vendor contract before cutting (demo)</div>
          {licenses.map((row) => (
            <div key={row[0]} style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 0", borderTop: `1px solid ${C.hair}` }}>
              <Glyph k={row[0]} size={32} />
              <span style={{ flex: 1, fontSize: 13 }}>{row[1]}</span>
              <span style={{ fontSize: 13, fontWeight: 600 }}>{row[2]}</span>
            </div>
          ))}
          <div style={{ marginTop: 6, fontSize: 12.5, color: C.ink2 }}>Potential ~$3,040/mo, based on the last 90 days of seats with no direct logins. Realized this month: $0. No seats have been cut.</div>
        </div>
        <div style={{ ...cardS, padding: 20 }}>
          <div style={eyebrow}>Approval bottlenecks</div>
          <div style={{ fontSize: 13, color: C.ink2, margin: "4px 0 10px" }}>Average wait per approval step (demo)</div>
          {waits.map((row, index) => (
            <div key={row[0]} style={{ display: "grid", gridTemplateColumns: "1fr 90px", gap: 10, alignItems: "center", padding: "6px 0" }}>
              <span style={{ fontSize: 13 }}>
                {row[0]}
                <span style={{ display: "block", marginTop: 4, height: 8, background: C.hair2, borderRadius: 999, overflow: "hidden" }}>
                  <span style={{ display: "block", height: "100%", width: `${(row[1] / 340) * 100}%`, background: index < 2 ? C.blue : C.blueMid, borderRadius: 999 }} />
                </span>
              </span>
              <span style={{ fontSize: 12.5, color: C.ink2, textAlign: "right" }}>{row[2]}</span>
            </div>
          ))}
          <div style={{ marginTop: 8, fontSize: 12.5, color: C.ink2 }}>Legal and Brand reviews hold up campaigns the longest.</div>
        </div>
        <div style={{ ...cardS, padding: 20 }} data-testid="blocked-actions">
          <div style={eyebrow}>Blocked actions</div>
          <div style={{ fontSize: 13, color: C.ink2, margin: "4px 0 8px" }}>A blocked action was refused. Nothing was written. Last 30 days.</div>
          <div style={{ fontSize: 28, fontWeight: 600, letterSpacing: -0.5, margin: "4px 0" }}>
            {blocked} <span style={{ fontSize: 13, color: C.ink2, fontWeight: 400 }}>refused</span>
          </div>
          {[
            ["Asked for margin fields (Salesforce)", 14 + iaas.blockedExtra.filter((item) => item.label.startsWith("Asked to see margin")).length],
            ["Payroll access (Workday)", 9],
            ["Another person’s PTO (Workday)", 8],
            ["Post to Slack without review", 6],
            ["Tried to self-approve a discount", iaas.blockedExtra.filter((item) => item.label.startsWith("Tried to self-approve")).length],
          ].filter((row) => Number(row[1]) > 0).map((row) => (
            <div key={String(row[0])} style={{ display: "flex", gap: 8, padding: "7px 0", borderTop: `1px solid ${C.hair}`, fontSize: 13 }}>
              <LockIcon size={13} />
              <span style={{ flex: 1 }}>{row[0]}</span>
              <span style={{ color: C.ink2 }}>{row[1]}</span>
            </div>
          ))}
          <div style={{ fontSize: 12.5, color: C.ink2, marginTop: 6 }}>Posting to Slack without a person reviewing the draft is blocked. A finance note stays a draft until someone sends it.</div>
        </div>
      </div>
      <div style={{ ...cardS, padding: 20, overflowX: "auto" }}>
        <div style={eyebrow}>Cost and time saved by department · last 30 days, estimated</div>
        <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 8, minWidth: 420 }}>
          <thead>
            <tr>
              {["Department", "Runs", "Time saved", "Cost saved"].map((heading) => (
                <th key={heading} style={{ textAlign: "left", fontSize: 11, fontWeight: 600, color: C.ink3, textTransform: "uppercase", letterSpacing: 0.5, padding: "6px 8px" }}>
                  {heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {dept.map((row) => {
              const tone = PASTELS[DEPT_PASTEL[row[0]] ?? 6];
              return (
                <tr key={row[0]}>
                  <td style={{ padding: "9px 8px", fontSize: 13, borderTop: `1px solid ${C.hair}`, fontWeight: 600 }}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
                      <span style={{ width: 26, height: 26, borderRadius: 8, display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700, background: tone.bg, color: tone.fg }}>
                        {row[0].split(" ").map((word) => word[0]).join("").slice(0, 2)}
                      </span>
                      {row[0]}
                    </span>
                  </td>
                  {row.slice(1).map((cell) => (
                    <td key={cell} style={{ padding: "9px 8px", fontSize: 13, borderTop: `1px solid ${C.hair}` }}>
                      {cell}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
        <div style={{ marginTop: 8, fontSize: 12.5, color: C.ink2 }}>96 + 54 + 71 + 63 + 38 + 22 = 344 hrs. That is the estimated time saved above.</div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(300px,1fr))", gap: 16 }}>
        <div style={{ ...cardS, padding: 20 }}>
          <div style={eyebrow}>Top plays and who built them</div>
          {[
            ["Luis Ortega", "Deal discount request", "32 hrs · 48 runs × 40 min · last 30 days", "48"],
            ["Nadia Park", "New-hire onboarding", "saved IT and HR ~28 hrs", "37"],
            ["Marcus Webb", "Weekly pipeline digest", "saved RevOps ~16 hrs", "31"],
            ["Nadia Park", "Offboarding checklist", "saved IT ~19 hrs", "21"],
          ].map((row) => (
            <div key={row[1]} style={{ display: "flex", gap: 10, padding: "10px 0", borderTop: `1px solid ${C.hair}`, alignItems: "center" }}>
              <span style={{ flex: 1, fontSize: 13 }}>
                <b>{row[1]}</b> by {row[0]}
                <br />
                <span style={{ color: C.ink2 }}>{row[0]}’s play {row[2]}</span>
              </span>
              <span style={{ fontSize: 12.5, color: C.ink2 }}>{row[3]} runs</span>
            </div>
          ))}
        </div>
        <div style={{ ...cardS, padding: 20 }}>
          <div style={eyebrow}>Top company-built agents</div>
          {[
            ["Deal Desk agent", "RevOps · Luis Ortega", "41 users", "32 hrs · last 30 days", "ag-dealdesk"],
            ["Finance agent", "Finance · Priya Nair", "58 agents ask it", "~22 hrs saved", "ag-finance"],
            ["IT agent", "IT · Morgan Lee", "33 runs", "~24 hrs saved", "ag-it"],
            ["People Ops agent", "People Ops · Nadia Park", "22 users", "~18 hrs saved", "ag-people"],
          ].map((row) => (
            <div key={row[0]} style={{ display: "flex", gap: 10, padding: "10px 0", borderTop: `1px solid ${C.hair}`, alignItems: "center" }}>
              <Glyph k={row[4]} size={32} />
              <span style={{ flex: 1, fontSize: 13 }}>
                <b>{row[0]}</b> <AgentBadge />
                <br />
                <span style={{ color: C.ink2 }}>Owned by {row[1]}</span>
              </span>
              <span style={{ fontSize: 12.5, color: C.ink2, textAlign: "right" }}>
                {row[2]}
                <br />
                {row[3]}
              </span>
            </div>
          ))}
        </div>
      </div>
      <div style={{ background: C.blueTint, border: `1px solid ${C.blueMid}`, borderRadius: 16, padding: "12px 16px", fontSize: 13, color: C.blueDeep, display: "flex", gap: 10, alignItems: "center" }}>
        <LockIcon size={14} color={C.blueDeep} />
        Team-level by default. Everyone can see what admins see about them.
      </div>
    </div>
  );
}

export function AccessView() {
  const iaas = useIaas();
  const [open, setOpen] = useState("");
  const persona = PERSONAS.find((item) => item.id === iaas.persona) ?? PERSONAS[0];
  const set = ACCESS[iaas.persona === "jordan" ? "admin" : iaas.persona];
  if (!set) {
    return (
      <div style={{ ...cardS, padding: 24, fontSize: 14, color: C.ink2 }}>
        My access for {persona.name} isn’t part of this demo. Switch to Sam, Dana, Jordan or Morgan in the menu.
      </div>
    );
  }
  return (
    <div data-testid="access-page" style={{ display: "grid", gap: 18 }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
        <h2 style={{ margin: 0, fontSize: 22, letterSpacing: -0.3 }}>My access</h2>
        <DemoTag />
        <span style={{ fontSize: 13, color: C.ink2 }}>
          Signed in as {persona.name}, {persona.role}
        </span>
      </div>
      <div style={{ background: C.blueTint, border: `1px solid ${C.blueMid}`, borderRadius: 14, padding: "10px 14px", fontSize: 13, color: C.blueDeep }}>
        Matches your access in each tool. IaaS never grants extra.
      </div>
      <AccessGroup title={`Tools · ${set.tools.length}`} items={set.tools} open={open} setOpen={setOpen} group="t" />
      <AccessGroup title={`Agents · ${set.agents.length}`} items={set.agents} open={open} setOpen={setOpen} group="a" />
      <div style={{ ...cardS, padding: 20, borderStyle: "dashed", boxShadow: "none" }}>
        <div style={eyebrow}>Not assigned to you</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(260px,1fr))", gap: 10, marginTop: 10 }}>
          {set.missing.map((item) => {
            const key = `${iaas.persona}:${item.key}`;
            const done = iaas.requested.includes(key);
            return (
              <div key={item.key} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", border: `1px solid ${C.hair}`, borderRadius: 14 }}>
                <Glyph k={item.key} size={34} grey />
                <span style={{ flex: 1, fontSize: 13 }}>
                  <b>{item.name}</b>
                  <br />
                  <span style={{ color: C.ink2 }}>{item.why}</span>
                </span>
                {done ? (
                  <span style={{ fontSize: 12, color: C.blueDeep, background: C.blueTint, borderRadius: 999, padding: "4px 10px", fontWeight: 600 }}>Requested · pending IT</span>
                ) : (
                  <button type="button" style={btnSmall} onClick={() => iaas.requestAccess(key)}>
                    Request access
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function AccessGroup({
  title,
  items,
  open,
  setOpen,
  group,
}: {
  title: string;
  items: AccessSet["tools"];
  open: string;
  setOpen: (value: string) => void;
  group: string;
}) {
  return (
    <div>
      <div style={{ ...eyebrow, marginBottom: 10 }}>{title}</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(280px,1fr))", gap: 12 }}>
        {items.map((item, index) => {
          const key = group + index;
          const isOpen = open === key;
          return (
            <div key={key} style={{ ...cardS, padding: 16, borderRadius: 16, borderColor: isOpen ? C.blueMid : C.hair, gridColumn: isOpen ? "1 / -1" : undefined }}>
              <button type="button" onClick={() => setOpen(isOpen ? "" : key)} style={{ all: "unset", cursor: "pointer", display: "block", width: "100%" }} aria-expanded={isOpen}>
                <div style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 10 }}>
                  <Glyph k={item.key} size={44} />
                  <span style={{ flex: 1, fontWeight: 600 }}>
                    {item.name}
                    {item.agent ? <AgentBadge /> : null}
                    {item.built ? <span style={{ display: "block", fontSize: 12, color: C.ink2, fontWeight: 400 }}>Built by {item.built}</span> : null}
                  </span>
                </div>
                <div style={{ fontSize: 12.5, color: C.ink2 }}>{item.can[0] || item.ask[0] || item.locked[0]}</div>
              </button>
              {isOpen ? (
                <div style={{ marginTop: 14, paddingTop: 14, borderTop: `1px solid ${C.hair}`, display: "grid", gap: 8, fontSize: 13 }}>
                  {item.can.map((line) => (
                    <div key={line}>Can do · {line}</div>
                  ))}
                  {item.ask.map((line) => (
                    <div key={line}>Needs approval · {line}</div>
                  ))}
                  {item.locked.map((line) => (
                    <div key={line} style={{ display: "flex", gap: 6 }}>
                      <LockIcon size={12} />
                      {line}
                    </div>
                  ))}
                  <div style={{ color: C.blueDeep }}>{item.tryText}</div>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function SetupView() {
  const iaas = useIaas();
  const [path, setPath] = useState<"admin" | "employee">("admin");
  const [step, setStep] = useState(0);
  const [signed, setSigned] = useState("");
  const [picked, setPicked] = useState<string[]>(["salesforce", "netsuite", "slack", "gmail", "calendar", "docs", "workday", "google", "servicenow", "jira"]);
  const [conn, setConn] = useState<string[]>([]);
  const [rules, setRules] = useState<boolean[]>([true, true, true, true, true]);
  const [files, setFiles] = useState<string[]>(["Discount policy.pdf", "PTO policy.pdf"]);
  const [team, setTeam] = useState("Sales");
  const [plays, setPlays] = useState<Record<string, boolean>>({});
  const [invited, setInvited] = useState(false);
  const [empSigned, setEmpSigned] = useState(false);
  const timer = useRef<number | null>(null);
  useEffect(() => () => {
    if (timer.current) window.clearInterval(timer.current);
  }, []);
  const steps = ["Sign in", "Discovery", "Connect", "Guardrails", "Pilot"];
  const toggle = (key: string) => setPicked((prev) => (prev.includes(key) ? prev.filter((item) => item !== key) : prev.concat(key)));
  const connectAll = () => {
    if (timer.current) window.clearInterval(timer.current);
    timer.current = window.setInterval(() => {
      setConn((current) => {
        const next = picked.find((key) => !current.includes(key));
        if (!next) {
          if (timer.current) window.clearInterval(timer.current);
          timer.current = null;
          return current;
        }
        return current.concat(next);
      });
    }, 420);
  };
  const ruleText: [string, string][] = [
    ["Reading is allowed", "Systems can read what you can already read"],
    ["Changes need approval", "Creating, updating or deleting asks a person first"],
    ["Messages are always drafts", "Email and Slack stay drafts until you send"],
    ["Payroll and other people’s data are locked", "Never readable through IaaS"],
    ["Read-only first week", "Look and suggest only, no changes, until you turn on actions"],
  ];
  const parsed: Record<string, string[]> = {
    "Discount policy.pdf": ["Discount over 10% → Sales Director approval", "Approved discount over 10% → notify Finance", "Over 20% → VP of Sales"],
    "PTO policy.pdf": ["3 or more days → manager approval", "Holidays observed on the nearest weekday", "Balance visible to the employee only"],
    "Expense policy.pdf": ["Over $500 → manager approval", "Over $5,000 → Finance approval"],
  };
  return (
    <div data-testid="setup-page" style={{ display: "grid", gap: 18 }}>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
        <h2 style={{ margin: 0, fontSize: 22, letterSpacing: -0.3 }}>Setup</h2>
        <DemoTag />
        <Tabs options={[{ v: "admin" as const, label: "Admin · about 15 min" }, { v: "employee" as const, label: "Employee · under 2 min" }]} value={path} onChange={setPath} />
      </div>
      {path === "admin" ? (
        <div style={{ ...cardS, padding: 22 }}>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 20 }}>
            {steps.map((label, index) => (
              <button key={label} type="button" onClick={() => setStep(index)} style={{ display: "flex", alignItems: "center", gap: 8, background: index === step ? C.blueTint : "transparent", border: "none", borderRadius: 999, padding: "6px 12px 6px 6px", cursor: "pointer" }}>
                <span style={{ width: 24, height: 24, borderRadius: "50%", background: index < step ? C.ink : index === step ? C.blue : C.hair, color: index <= step ? "#fff" : C.ink2, display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700 }}>
                  {index < step ? <CheckIcon size={12} /> : index + 1}
                </span>
                <span style={{ fontSize: 13, fontWeight: 600, color: index === step ? C.blueDeep : C.ink2 }}>{label}</span>
              </button>
            ))}
          </div>
          {step === 0 ? (
            <div style={{ display: "grid", gap: 14, maxWidth: 420 }}>
              <h3 style={{ margin: 0, fontSize: 18 }}>Sign in with Okta</h3>
              <div style={{ fontSize: 13.5, color: C.ink2 }}>Use your company identity. IaaS reads which apps your people already use. It doesn’t create new logins.</div>
              <button type="button" style={{ ...btnPrimary, display: "flex", gap: 10, alignItems: "center", justifyContent: "center" }} onClick={() => setSigned("Okta")}>
                <Glyph k="okta" size={28} />
                Sign in with Okta
              </button>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button type="button" style={{ ...btnQuiet, display: "flex", gap: 8, alignItems: "center" }} onClick={() => setSigned("Google")}>
                  <Glyph k="google" size={28} />
                  Google
                </button>
                <button type="button" style={{ ...btnQuiet, display: "flex", gap: 8, alignItems: "center" }} onClick={() => setSigned("Microsoft")}>
                  <Glyph k="microsoft" size={28} />
                  Microsoft
                </button>
              </div>
              {signed ? <div style={{ background: C.greenTint, borderRadius: 12, padding: "9px 12px", fontSize: 13 }}>Signed in as Dana Cole, Admin via {signed} (demo)</div> : null}
            </div>
          ) : null}
          {step === 1 ? (
            <div style={{ display: "grid", gap: 14 }}>
              <h3 style={{ margin: 0, fontSize: 18 }}>We found 23 apps in your Okta.</h3>
              <div style={{ fontSize: 13.5, color: C.ink2 }}>{picked.length} selected · you can add the rest later.</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(150px,1fr))", gap: 10 }}>
                {DISC_APPS.map((key) => (
                  <div key={key} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", border: `1px solid ${picked.includes(key) ? C.blueMid : C.hair}`, background: picked.includes(key) ? C.blueTint : "#fff", borderRadius: 14 }}>
                    <Box on={picked.includes(key)} onChange={() => toggle(key)} label={`Select ${LOGOS[key]}`} />
                    <Glyph k={key} size={34} />
                    <span style={{ fontSize: 12.5, fontWeight: 600 }}>{LOGOS[key]}</span>
                  </div>
                ))}
              </div>
              <div style={{ fontSize: 12.5, color: C.ink3 }}>Also found, not connected yet: {OTHER_APPS.join(" · ")}</div>
            </div>
          ) : null}
          {step === 2 ? (
            <div style={{ display: "grid", gap: 14 }}>
              <h3 style={{ margin: 0, fontSize: 18 }}>Connect with one-click admin approval</h3>
              <button type="button" style={btnPrimary} onClick={connectAll}>
                Approve all {picked.length}
              </button>
              {picked.map((key) => (
                <div key={key} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 12px", border: `1px solid ${C.hair}`, borderRadius: 14 }}>
                  <Glyph k={key} size={34} />
                  <span style={{ flex: 1, fontSize: 13, fontWeight: 600 }}>{LOGOS[key]}</span>
                  {conn.includes(key) ? (
                    <span style={{ fontSize: 12, fontWeight: 600, display: "inline-flex", gap: 4, alignItems: "center" }}>
                      <CheckIcon size={12} color={C.ink} />
                      Connected
                    </span>
                  ) : (
                    <button type="button" style={btnSmall} onClick={() => setConn((current) => current.concat(key))}>
                      Approve
                    </button>
                  )}
                </div>
              ))}
              <div style={{ fontSize: 13, color: C.ink2 }}>
                {conn.length} of {picked.length} connected. Each tool keeps its own permissions.
              </div>
            </div>
          ) : null}
          {step === 3 ? (
            <div style={{ display: "grid", gap: 16 }}>
              <h3 style={{ margin: 0, fontSize: 18 }}>Guardrails: safe defaults</h3>
              {ruleText.map((rule, index) => (
                <Switch key={rule[0]} on={rules[index]} disabled={index === 3} onChange={(value) => setRules((current) => current.map((item, itemIndex) => (itemIndex === index ? value : item)))} label={rule[0]} sub={rule[1]} />
              ))}
              {files.map((file) => (
                <div key={file} style={{ border: `1px solid ${C.hair}`, borderRadius: 14, padding: "10px 12px" }}>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{file}</div>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
                    {parsed[file].map((rule) => (
                      <span key={rule} style={{ fontSize: 12, background: C.blueTint, color: C.blueDeep, borderRadius: 999, padding: "3px 10px" }}>
                        {rule}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
              {files.includes("Expense policy.pdf") ? null : (
                <button type="button" style={{ ...btnQuiet, borderStyle: "dashed" }} onClick={() => setFiles((current) => current.concat("Expense policy.pdf"))}>
                  + Upload a policy (demo adds Expense policy.pdf)
                </button>
              )}
            </div>
          ) : null}
          {step === 4 ? (
            <div style={{ display: "grid", gap: 14 }}>
              <h3 style={{ margin: 0, fontSize: 18 }}>Pilot with one team</h3>
              <Tabs options={Object.keys(STARTERS).map((key) => ({ v: key, label: key }))} value={team} onChange={(value) => { setTeam(value); setInvited(false); }} />
              {STARTERS[team].map((play) => {
                const key = team + play;
                const on = plays[key] !== false;
                return (
                  <div key={key} style={{ display: "flex", gap: 10, alignItems: "center", padding: "9px 12px", border: `1px solid ${C.hair}`, borderRadius: 14 }}>
                    <Box on={on} onChange={(value) => setPlays((current) => ({ ...current, [key]: value }))} label={play} />
                    <span style={{ fontSize: 13.5 }}>{play}</span>
                  </div>
                );
              })}
              {invited ? (
                <div style={{ background: C.greenTint, borderRadius: 12, padding: "10px 14px", fontSize: 13.5 }}>Invited 14 people in {team} (demo).</div>
              ) : (
                <button type="button" style={btnPrimary} onClick={() => setInvited(true)}>
                  Invite {team}
                </button>
              )}
            </div>
          ) : null}
          <div style={{ display: "flex", gap: 10, marginTop: 22 }}>
            {step > 0 ? (
              <button type="button" style={btnQuiet} onClick={() => setStep(step - 1)}>
                Back
              </button>
            ) : null}
            {step < 4 ? (
              <button type="button" style={btnPrimary} onClick={() => setStep(step + 1)}>
                Continue
              </button>
            ) : null}
          </div>
        </div>
      ) : (
        <div style={{ ...cardS, padding: 24, display: "grid", gap: 16 }}>
          {!empSigned ? (
            <div style={{ display: "grid", gap: 12, maxWidth: 420 }}>
              <h3 style={{ margin: 0, fontSize: 18 }}>Sign in with your company login</h3>
              <button type="button" style={{ ...btnPrimary, display: "flex", gap: 10, alignItems: "center", justifyContent: "center" }} onClick={() => setEmpSigned(true)}>
                <Glyph k="okta" size={28} />
                Continue with Okta SSO
              </button>
            </div>
          ) : (
            <div style={{ display: "grid", gap: 16 }}>
              <h3 style={{ margin: 0, fontSize: 18 }}>Here’s what I can do with your access</h3>
              <div style={{ fontSize: 13, color: C.ink2 }}>Signed in as Sam Rivera, Sales Rep (demo)</div>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <button type="button" style={btnPrimary} onClick={() => iaas.run("discount")}>
                  Try your first request
                </button>
                <button type="button" style={btnQuiet} onClick={() => { iaas.setPersona("sam"); iaas.go("access"); }}>
                  See everything I can use
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function InboxView() {
  const iaas = useIaas();
  const waiting = (Object.keys(SCENARIOS) as ScId[]).filter((id) => {
    const scenario = SCENARIOS[id];
    const run = iaas.runs[id];
    const gate = scenario.gates.find((item) => !run.dec[item.id] && run.t >= item.at - 0.0001);
    return Boolean(gate && gate.owner === "dana");
  });
  return (
    <div data-testid="inbox-page" style={{ maxWidth: 760, margin: "0 auto", display: "grid", gap: 14 }}>
      <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <h2 style={{ margin: 0, fontSize: 22, letterSpacing: -0.3 }}>Waiting on me</h2>
        <DemoTag />
      </div>
      {waiting.map((id) => (
        <div key={id} style={{ ...cardS, padding: 18, display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
          <Glyph k="ag-approvals" size={40} />
          <span style={{ flex: 1, minWidth: 220, fontSize: 13.5 }}>
            <b>Northwind renewal discount</b>
            <br />
            <span style={{ color: C.ink2 }}>{iaas.fill("From Sam Rivera via the Approvals agent · {{terms}}")}</span>
          </span>
          <button type="button" style={btnPrimary} onClick={() => iaas.choose(id, true)}>
            Review
          </button>
        </div>
      ))}
      <div style={{ ...cardS, padding: 18, display: "flex", gap: 12, alignItems: "center" }}>
        <Glyph k="workday" size={40} />
        <span style={{ flex: 1, fontSize: 13.5 }}>
          <b>Time off · Sam Rivera</b>
          <br />
          <span style={{ color: C.ink2 }}>Tue Jul 6 – Fri Jul 9 · 4 days · filed through Workday</span>
        </span>
        <span style={{ fontSize: 12.5, color: C.ink3 }}>Example item</span>
      </div>
      {waiting.length ? null : <div style={{ fontSize: 13, color: C.ink3 }}>No discount requests right now. Run “Deal discount request” as Sam to send one.</div>}
    </div>
  );
}
