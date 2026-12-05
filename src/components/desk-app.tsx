"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

import { Mark } from "@/components/mark";
import { VoiceButton } from "@/components/voice-button";
import { LockChip, SourceChip, ValueOrLock } from "@/components/source-chip";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { DeskView } from "@/lib/desk-types";
import { isRedacted } from "@/lib/domain";
import { money, percent, when } from "@/lib/format";
import { cn } from "@/lib/utils";

const SUGGESTED = "Handle Acme's discount request from today's call.";

export function DeskApp() {
  const [userId, setUserId] = useState("user-sam");
  const [token, setToken] = useState<string | null>(null);
  const [view, setView] = useState<DeskView | null>(null);
  const [mode, setMode] = useState<"visual" | "chat">("visual");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [prompt, setPrompt] = useState(SUGGESTED);
  const [messages, setMessages] = useState<{ role: "user" | "assistant"; text: string }[]>([]);
  const [drawer, setDrawer] = useState(false);
  const [counter, setCounter] = useState(11);
  const [rejectReason, setRejectReason] = useState("");
  const [emailBody, setEmailBody] = useState("");
  const [nextStep, setNextStep] = useState("");
  const followed = useRef(false);
  const requestId = useRef(0);
  const tokenRef = useRef<string | null>(null);
  const epoch = useRef(0);

  const remember = useCallback((nextToken: string, nextView: DeskView) => {
    epoch.current += 1;
    tokenRef.current = nextToken;
    sessionStorage.setItem("iaas-token", nextToken);
    sessionStorage.setItem("iaas-user", nextView.me.id);
    setToken(nextToken);
    setView(nextView);
  }, []);

  const load = useCallback(
    async (nextUser: string, nextToken: string | null, reset = false) => {
      const id = ++requestId.current;
      const seen = epoch.current;
      const response = await fetch(reset ? "/api/demo/reset" : "/api/session", {
        method: reset ? "POST" : "GET",
        headers: {
          "x-demo-user": nextUser,
          ...(nextToken && !reset ? { "x-state-token": nextToken } : {}),
        },
      });
      const data = (await response.json()) as { ok: boolean; error?: string; token?: string; view?: DeskView };
      if (id !== requestId.current || seen !== epoch.current) return;
      if (!data.ok || !data.token || !data.view) {
        if (!reset) {
          await load(nextUser, null, true);
          return;
        }
        setError(data.error ?? "The desk could not be loaded.");
        return;
      }
      remember(data.token, data.view);
      if (reset) {
        setMessages([]);
        setNotice("Demo reset.");
        setEmailBody("");
        setNextStep("");
        followed.current = false;
        setDrawer(false);
      }
    },
    [remember],
  );

  useEffect(() => {
    const savedUser = sessionStorage.getItem("iaas-user") || "user-sam";
    const savedToken = sessionStorage.getItem("iaas-token");
    setUserId(savedUser);
    void load(savedUser, savedToken);
  }, [load]);

  async function runPrompt(text: string, inputSource: "voice" | "typed" = "typed") {
    const currentToken = tokenRef.current;
    if (!currentToken) return;
    setBusy(true);
    setError(null);
    if (mode === "chat" || inputSource === "voice") {
      setMessages((current) => [...current, { role: "user", text }]);
    }
    try {
      const response = await fetch("/api/agent", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-demo-user": userId,
          "x-state-token": currentToken,
        },
        body: JSON.stringify({ prompt: text, mode, channel: "workspace", inputSource }),
      });
      const reader = response.body?.getReader();
      if (!reader) throw new Error("No stream.");
      const decoder = new TextDecoder();
      let buffer = "";
      while (true) {
        const chunk = await reader.read();
        if (chunk.done) break;
        buffer += decoder.decode(chunk.value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          const event = JSON.parse(line) as { type: string; text?: string; token?: string; view?: DeskView; error?: string };
          if (event.error) setError(event.error);
          if (event.token && event.view) remember(event.token, event.view);
          if (event.type === "done" && event.text) {
            setNotice(event.text);
            setMessages((current) => [...current, { role: "assistant", text: event.text! }]);
          }
        }
      }
    } catch {
      setError("The agent could not finish that request.");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (!view || view.me.role !== "rep" || busy) return;
    const decided = view.actions.some(
      (action) => action.type === "discount" && (action.status === "approved" || action.status === "countered"),
    );
    const drafted = view.actions.some((action) => action.type === "crm_update");
    if (decided && !drafted && !followed.current) {
      followed.current = true;
      void runPrompt("Draft the CRM update and the follow-up email.");
    }
  }, [view, busy]);

  async function post(path: string, body?: unknown) {
    const currentToken = tokenRef.current;
    if (!currentToken) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(path, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-demo-user": userId,
          "x-state-token": currentToken,
        },
        body: JSON.stringify(body ?? {}),
      });
      const data = (await response.json()) as { ok: boolean; error?: string; message?: string; token?: string; view?: DeskView };
      if (data.token && data.view) remember(data.token, data.view);
      if (!data.ok) setError(data.error ?? "That action was refused.");
      else setNotice(data.message ?? null);
    } catch {
      setError("The action could not be completed.");
    } finally {
      setBusy(false);
    }
  }

  const workspace = Boolean(view && view.revealed.length > 0);

  return (
    <div className="min-h-screen">
      <header className="border-b border-[#2a261f] bg-[#1c1915] text-[#f6f1e8]">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-3 px-5 py-3">
          <div className="flex items-center gap-3">
            <Mark />
            <div>
              <div className="font-display text-2xl leading-none">Interface</div>
              <div className="mt-1 text-[10px] tracking-[0.22em] text-[#cfc4b4] uppercase">as a service</div>
            </div>
          </div>
          <div role="radiogroup" aria-label="Role" className="flex gap-1 rounded-full bg-white/8 p-1">
            {(view?.users ?? []).map((user) => (
              <button
                key={user.id}
                type="button"
                role="radio"
                aria-checked={user.id === userId}
                data-testid={`role-${user.id}`}
                className={cn(
                  "flex items-center gap-2 rounded-full px-3 py-1.5 text-left",
                  user.id === userId ? "bg-[#f4efe6] text-[#1c1915]" : "text-[#f6f1e8]/85",
                )}
                onClick={() => {
                  setUserId(user.id);
                  setNotice(null);
                  void load(user.id, tokenRef.current);
                }}
              >
                <span className="grid size-7 place-items-center rounded-full bg-[#0f6e62] text-[11px] font-semibold text-white">
                  {user.name.split(" ").map((part) => part[0]).join("")}
                </span>
                <span>
                  <span className="block text-sm leading-tight font-medium">{user.name}</span>
                  <span className="block text-[10px] tracking-[0.12em] uppercase opacity-70">{user.role}</span>
                </span>
              </button>
            ))}
          </div>
          <div className="ml-auto flex items-center gap-2">
            <span data-testid="demo-badge" className="rounded-full border border-white/15 px-2.5 py-1 text-[11px]">
              {view?.runtime.mode === "live" ? `Live: ${view.runtime.model.split("/").at(-1)}` : "Scripted demo"}
            </span>
            <div className="flex rounded-full bg-white/8 p-1">
              {(["visual", "chat"] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  data-testid={`mode-${item}`}
                  className={cn("rounded-full px-3 py-1 text-sm capitalize", mode === item ? "bg-[#f4efe6] text-[#1c1915]" : "")}
                  onClick={() => setMode(item)}
                >
                  {item}
                </button>
              ))}
            </div>
            <a href="/metrics" className="rounded-lg border border-white/20 px-2.5 py-1 text-sm">
              Metrics
            </a>
            <Button
              variant="outline"
              className="border-white/20 bg-transparent text-[#f6f1e8]"
              data-testid="reset-demo"
              onClick={() => void load(userId, null, true)}
            >
              Reset demo
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto grid max-w-[1440px] gap-4 px-5 py-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <section className="min-w-0">
          {error && (
            <p role="alert" className="mb-3 rounded-2xl border border-[#e7b2a6] bg-[#fbe8e2] px-4 py-3 text-sm">
              {error}
            </p>
          )}
          {view?.metrics.at(-1)?.inputSource && (
            <p className="mb-3">
              <span
                data-testid="input-source"
                className="rounded-full bg-[#1c1915] px-2.5 py-1 text-[11px] tracking-[0.14em] text-[#f6f1e8] uppercase"
              >
                {view.metrics.at(-1)?.inputSource === "voice" ? "Voice" : "Typed"}
              </span>
            </p>
          )}
          {notice && !error && (
            <p
              role="status"
              data-testid="agent-notice"
              className={
                isBlockNotice(notice)
                  ? "mb-3 rounded-2xl border border-[#e7b2a6] bg-[#fbe8e2] px-4 py-3 text-sm text-[#3d241e]"
                  : "mb-3 rounded-2xl bg-[#e7f3f0] px-4 py-3 text-sm text-[#143f38]"
              }
            >
              {notice}
            </p>
          )}
          {!view && <div className="h-80 animate-pulse rounded-3xl bg-card ring-1 ring-foreground/10" />}
          {view && mode === "chat" && (
            <ChatPane
              messages={messages}
              busy={busy}
              prompt={prompt}
              onPrompt={setPrompt}
              onSend={() => void runPrompt(prompt, "typed")}
              onVoice={(text) => {
                setPrompt(text);
                void runPrompt(text, "voice");
              }}
            />
          )}
          {view && mode === "visual" && !workspace && (
            <Home
              view={view}
              prompt={prompt}
              busy={busy}
              onPrompt={setPrompt}
              onRun={() => void runPrompt(prompt, "typed")}
              onSuggest={() => void runPrompt(view.suggestedPrompt, "typed")}
              onVoice={(text) => {
                setPrompt(text);
                void runPrompt(text, "voice");
              }}
            />
          )}
          {view && mode === "visual" && workspace && (
            <Canvas
              view={view}
              busy={busy}
              counter={counter}
              setCounter={setCounter}
              rejectReason={rejectReason}
              setRejectReason={setRejectReason}
              emailBody={emailBody}
              setEmailBody={setEmailBody}
              nextStep={nextStep}
              setNextStep={setNextStep}
              onRun={() => void runPrompt(SUGGESTED)}
              onOffer10={() => void runPrompt("Offer 10% within my authority.")}
              onAction={(path, body) => void post(path, body)}
              onOpenRecord={() => setDrawer(true)}
            />
          )}
          {view && workspace && (
            <details data-testid="timeline" className="mt-4 rounded-2xl bg-card px-4 py-3 ring-1 ring-foreground/10">
              <summary className="cursor-pointer text-sm font-medium">Step timeline · {view.timeline.length} calls</summary>
              <ol className="mt-3 space-y-1 text-sm text-muted-foreground">
                {view.timeline.map((step) => (
                  <li key={step.id}>
                    {step.tool} — {step.summary}
                  </li>
                ))}
              </ol>
            </details>
          )}
        </section>
        <aside className="space-y-4">
          {view && <Approvals view={view} busy={busy} counter={counter} setCounter={setCounter} rejectReason={rejectReason} setRejectReason={setRejectReason} emailBody={emailBody} nextStep={nextStep} onAction={(path, body) => void post(path, body)} />}
          {view && <PermissionMap view={view} />}
        </aside>
      </main>
      {view && drawer && <RecordDrawer view={view} onClose={() => setDrawer(false)} />}
    </div>
  );
}

function Home({
  view,
  prompt,
  busy,
  onPrompt,
  onRun,
  onSuggest,
  onVoice,
}: {
  view: DeskView;
  prompt: string;
  busy: boolean;
  onPrompt: (value: string) => void;
  onRun: () => void;
  onSuggest: () => void;
  onVoice: (text: string) => void;
}) {
  return (
    <div className="space-y-4">
      <article className="rounded-3xl bg-card p-6 ring-1 ring-foreground/10">
        <SourceChip name="Demo CRM" />
        <p className="mt-4 text-[11px] tracking-[0.16em] text-[#8a5a2b] uppercase">Call ended {view.meeting.endedAt}</p>
        <h1 className="font-display mt-2 text-4xl tracking-tight">{view.meeting.account}</h1>
        <p className="mt-1 text-lg">{view.meeting.title}</p>
        <p className="mt-2 max-w-xl text-sm text-muted-foreground">
          Tom Becker asked for 12% off a 2-year renewal on today's call. Priya Shah is the champion. RouteIQ is the alternative.
        </p>
      </article>
      <form
        className="rounded-3xl bg-card p-4 ring-1 ring-foreground/10"
        onSubmit={(event) => {
          event.preventDefault();
          onRun();
        }}
      >
        <label className="text-[11px] tracking-[0.16em] text-muted-foreground uppercase" htmlFor="command">
          Command
        </label>
        <div className="mt-2 flex items-start gap-2">
          <Textarea id="command" data-testid="command" className="min-h-20 flex-1" value={prompt} onChange={(event) => onPrompt(event.target.value)} />
          <VoiceButton testId="voice-command" disabled={busy} onTranscript={onPrompt} onSubmit={onVoice} />
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button type="submit" data-testid="run-prompt" disabled={busy}>
            {busy ? "Working" : "Run"}
          </Button>
          <Button type="button" variant="outline" data-testid="suggested-prompt" disabled={busy} onClick={onSuggest}>
            {view.suggestedPrompt}
          </Button>
        </div>
      </form>
      <p className="text-sm text-muted-foreground">
        Also in Demo CRM: {view.otherAccounts.map((account) => `${account.name} (${account.stage})`).join(" · ")}
      </p>
    </div>
  );
}

function Canvas(props: {
  view: DeskView;
  busy: boolean;
  counter: number;
  setCounter: (value: number) => void;
  rejectReason: string;
  setRejectReason: (value: string) => void;
  emailBody: string;
  setEmailBody: (value: string) => void;
  nextStep: string;
  setNextStep: (value: string) => void;
  onRun: () => void;
  onOffer10: () => void;
  onAction: (path: string, body?: unknown) => void;
  onOpenRecord: () => void;
}) {
  const { view } = props;
  const discount = [...view.actions].reverse().find((action) => action.type === "discount");
  const crm = view.actions.find((action) => action.type === "crm_update");
  const email = view.actions.find((action) => action.type === "email");
  return (
    <div className="space-y-4">
      {view.deal && <DealCard view={view} />}
      {view.notes && <NotesCard view={view} />}
      {view.pricing && <PricingCard view={view} busy={props.busy} onOffer10={props.onOffer10} />}
      {view.approvalCase && <CaseCard view={view} />}
      {discount && (
        <DiscountCard
          view={view}
          actionId={discount.id}
          busy={props.busy}
          counter={props.counter}
          setCounter={props.setCounter}
          rejectReason={props.rejectReason}
          setRejectReason={props.setRejectReason}
          onAction={props.onAction}
        />
      )}
      {crm && (
        <CrmCard
          view={view}
          busy={props.busy}
          nextStep={props.nextStep || String(crm.payload.nextStep ?? "")}
          setNextStep={props.setNextStep}
          onAction={props.onAction}
        />
      )}
      {email && (
        <EmailCard
          view={view}
          busy={props.busy}
          body={props.emailBody || String(email.payload.body ?? "")}
          setBody={props.setEmailBody}
          onAction={props.onAction}
        />
      )}
      {(view.outbox.length > 0 || view.deal?.stage === "Commit") && (
        <div className="flex gap-2">
          <Button variant="outline" data-testid="open-record" onClick={props.onOpenRecord}>
            Open record drawer
          </Button>
        </div>
      )}
    </div>
  );
}

function CardShell({
  testId,
  source,
  title,
  status,
  children,
}: {
  testId: string;
  source: string;
  title: string;
  status: string;
  children: ReactNode;
}) {
  return (
    <article data-testid={testId} className="rounded-3xl bg-card p-5 ring-1 ring-foreground/10">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SourceChip name={source} />
        <span className="text-[11px] tracking-[0.14em] text-muted-foreground uppercase">{status}</span>
      </div>
      <h2 className="font-display mt-3 text-2xl tracking-tight">{title}</h2>
      <div className="mt-3">{children}</div>
    </article>
  );
}

function DealCard({ view }: { view: DeskView }) {
  const deal = view.deal!;
  return (
    <CardShell testId="card-deal" source="Demo CRM" title={deal.name} status={deal.stage}>
      <p className="text-sm text-muted-foreground">
        {deal.account} · {deal.seats} seats · {deal.termMonths / 12}-year term · close {deal.closeDate} · vs {deal.competitor}
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <Metric label="ACV" value={money(deal.amountACV)} />
        <Metric label="TCV" value={money(deal.tcv)} />
        <Metric label="List ACV" value={money(deal.listACV)} />
      </div>
      <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
        {deal.contacts.map((contact) => (
          <div key={contact.email}>
            <dt className="text-muted-foreground">{contact.role}</dt>
            <dd>
              {contact.name}, {contact.title}
            </dd>
          </div>
        ))}
        <div>
          <dt className="text-muted-foreground">Margin at {percent(deal.discountPct)} applied</dt>
          <dd data-testid="lock-margin">{isRedacted(deal.marginPct) ? <LockChip /> : percent(deal.marginPct)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Cost / seat</dt>
          <dd data-testid="lock-cost">{isRedacted(deal.costPerSeat) ? <LockChip /> : money(Number(deal.costPerSeat))}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Floor price</dt>
          <dd data-testid="lock-floor">{isRedacted(deal.floorACV) ? <LockChip /> : `${money(Number(deal.floorACV))} ACV`}</dd>
        </div>
      </dl>
    </CardShell>
  );
}

function NotesCard({ view }: { view: DeskView }) {
  const notes = view.notes!;
  return (
    <CardShell testId="card-notes" source="Demo Notes" title={`Call ended ${notes.endedAt}`} status="done">
      <p className="text-sm leading-relaxed">{notes.summary}</p>
      <ul className="mt-3 space-y-2 text-sm">
        {notes.transcriptExcerpt?.map((line) => (
          <li key={line} className="rounded-2xl bg-[#f6f1e8] px-3 py-2">
            {line}
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm text-muted-foreground">
        {notes.dates?.map((item) => `${item.label} ${item.date}`).join(" · ")}
      </p>
    </CardShell>
  );
}

function PricingCard({ view, busy, onOffer10 }: { view: DeskView; busy: boolean; onOffer10: () => void }) {
  const pricing = view.pricing!;
  const open = view.actions.some((action) => action.type === "discount");
  return (
    <CardShell testId="card-pricing" source="Pricing service (headless, demo)" title="Quote options" status="done">
      <table className="w-full text-left text-sm">
        <thead className="text-[11px] tracking-[0.12em] text-muted-foreground uppercase">
          <tr>
            <th className="py-1">Discount</th>
            <th>ACV</th>
            <th>TCV</th>
            <th>Approver</th>
            <th>Margin</th>
          </tr>
        </thead>
        <tbody>
          {pricing.rows.map((row) => (
            <tr key={row.discountPct} className="border-t border-border/70">
              <td className="py-2">{percent(row.discountPct)}</td>
              <td>{money(row.acv)}</td>
              <td>{money(row.tcv)}</td>
              <td>{row.approver}</td>
              <td>{isRedacted(row.marginPct) ? <LockChip /> : percent(row.marginPct)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-sm text-muted-foreground">
        Floor price <ValueOrLock value={isRedacted(pricing.rows[0]?.floorACV) ? pricing.rows[0]?.floorACV : money(Number(pricing.rows[0]?.floorACV))} />
      </p>
      {view.me.role === "rep" && !open && (
        <Button className="mt-3" variant="outline" data-testid="offer-10" disabled={busy} onClick={onOffer10}>
          Offer 10% now
        </Button>
      )}
    </CardShell>
  );
}

function CaseCard({ view }: { view: DeskView }) {
  const item = view.approvalCase!;
  const discount = view.actions.find((action) => action.type === "discount");
  const status =
    !discount || discount.status === "pending" || discount.status === "escalated" ? "needs approval" : discount.status;
  return (
    <CardShell testId="card-case" source="Deal desk" title="Approval case" status={status}>
      <p className="text-sm leading-relaxed">{item.summary}</p>
      <p className="mt-2 text-sm"><span className="text-muted-foreground">Rationale. </span>{item.rationale}</p>
      <p className="mt-2 text-sm"><span className="text-muted-foreground">Risk. </span>{item.risk}</p>
      <p className="mt-2 text-sm"><span className="text-muted-foreground">Recommendation. </span>{item.recommendation}</p>
    </CardShell>
  );
}

function DiscountCard({
  view,
  actionId,
  busy,
  counter,
  setCounter,
  rejectReason,
  setRejectReason,
  onAction,
}: {
  view: DeskView;
  actionId: string;
  busy: boolean;
  counter: number;
  setCounter: (value: number) => void;
  rejectReason: string;
  setRejectReason: (value: string) => void;
  onAction: (path: string, body?: unknown) => void;
}) {
  const action = view.actions.find((item) => item.id === actionId)!;
  const approval = action.approval;
  const list = view.deal?.listACV ?? 120000;
  const term = view.deal?.termMonths ?? 24;
  const liveAcv = Math.round(list * (1 - counter / 100));
  const liveTcv = Math.round(liveAcv * (term / 12));
  const routed = view.users.find((user) => user.id === approval?.routedToUserId);
  const pending = approval?.decision === "pending";
  const mine = approval?.routedToUserId === view.me.id;
  const status = action.status === "escalated" ? "escalated" : action.status;
  return (
    <CardShell testId="card-discount" source="Pricing service (headless, demo)" title={action.status === "escalated" ? `Approval request → ${routed?.name}` : "Discount request"} status={status}>
      {action.status === "escalated" && view.me.role === "rep" && (
        <p className="text-sm">Blocked by policy: rep limit 10%. Pending {routed?.name}.</p>
      )}
      <p className="mt-2 text-sm">
        Requested {percent(Number(action.payload.pct))} · {money(Number(action.payload.acv))} ACV · {money(Number(action.payload.tcv))} TCV
      </p>
      {pending && mine && (
        <div className="mt-4 space-y-3">
          <div className="flex flex-wrap gap-2">
            <Button data-testid="approve-discount" disabled={busy} onClick={() => onAction(`/api/actions/${actionId}/approve`, { reason: "Approved from the workspace." })}>
              Approve {percent(Number(action.payload.pct))}
            </Button>
          </div>
          <label className="block text-sm">
            Counter {percent(counter)} · {money(liveAcv)} ACV · {money(liveTcv)} TCV
            <input
              data-testid="counter-slider"
              className="mt-2 w-full"
              type="range"
              min={1}
              max={view.me.discountLimitPct}
              step={1}
              value={counter}
              onChange={(event) => setCounter(Number(event.target.value))}
            />
          </label>
          <Button data-testid="counter-discount" variant="secondary" disabled={busy} onClick={() => onAction(`/api/actions/${actionId}/counter`, { counterPct: counter })}>
            Counter at {percent(counter)}
          </Button>
          <Textarea data-testid="reject-reason" placeholder="Reason required to reject" value={rejectReason} onChange={(event) => setRejectReason(event.target.value)} />
          <Button data-testid="reject-discount" variant="outline" disabled={busy || !rejectReason.trim()} onClick={() => onAction(`/api/actions/${actionId}/reject`, { reason: rejectReason })}>
            Reject
          </Button>
        </div>
      )}
      {!pending && (
        <p className="mt-2 text-sm">
          Decision: {action.status}.{" "}
          {view.actions.some((item) => item.type === "crm_update" && item.status === "executed")
            ? "The CRM update was written from the field diff."
            : "The CRM has not been written yet."}
        </p>
      )}
    </CardShell>
  );
}

function CrmCard({
  view,
  busy,
  nextStep,
  setNextStep,
  onAction,
}: {
  view: DeskView;
  busy: boolean;
  nextStep: string;
  setNextStep: (value: string) => void;
  onAction: (path: string, body?: unknown) => void;
}) {
  const action = view.actions.find((item) => item.type === "crm_update")!;
  const before = action.before ?? {};
  return (
    <CardShell testId="card-crm" source="Demo CRM" title="Field diff" status={action.status}>
      <dl className="space-y-2 text-sm">
        <Diff label="Amount" before={money(Number(before.amountACV))} after={money(Number(action.payload.amountACV))} />
        <Diff label="Stage" before={String(before.stage)} after={String(action.payload.stage)} />
        <Diff label="Term" before={`${Number(before.termMonths)} months`} after={`${Number(action.payload.termMonths)} months`} />
      </dl>
      <label className="mt-3 block text-sm">
        Next step
        <Input className="mt-1" data-testid="crm-next-step" value={nextStep} onChange={(event) => setNextStep(event.target.value)} />
      </label>
      {action.status === "pending" && view.me.role === "rep" && (
        <Button className="mt-3" data-testid="approve-crm" disabled={busy} onClick={() => onAction(`/api/actions/${action.id}/approve`, { nextStep })}>
          Approve CRM update
        </Button>
      )}
      {action.status === "executed" && <p className="mt-3 text-sm text-[#1d6b45]">{crmReceipt(view, action)}</p>}
    </CardShell>
  );
}

function EmailCard({
  view,
  busy,
  body,
  setBody,
  onAction,
}: {
  view: DeskView;
  busy: boolean;
  body: string;
  setBody: (value: string) => void;
  onAction: (path: string, body?: unknown) => void;
}) {
  const action = view.actions.find((item) => item.type === "email")!;
  return (
    <CardShell testId="card-email" source="Demo outbox" title="Follow-up draft" status={action.status}>
      <p className="text-sm text-muted-foreground">To {String(action.payload.toName)} · {String(action.payload.to)}</p>
      <p className="mt-1 text-sm font-medium">{String(action.payload.subject)}</p>
      <Textarea data-testid="email-body" className="mt-3 min-h-40" value={body} onChange={(event) => setBody(event.target.value)} />
      {action.status === "pending" && view.me.role === "rep" && (
        <Button className="mt-3" data-testid="approve-email" disabled={busy} onClick={() => onAction(`/api/actions/${action.id}/approve`, { body })}>
          Approve follow-up
        </Button>
      )}
      {action.status === "executed" && <p className="mt-3 text-sm text-[#1d6b45]">Queued in Demo outbox (not sent).</p>}
    </CardShell>
  );
}

function Approvals(props: {
  view: DeskView;
  busy: boolean;
  counter: number;
  setCounter: (value: number) => void;
  rejectReason: string;
  setRejectReason: (value: string) => void;
  emailBody: string;
  nextStep: string;
  onAction: (path: string, body?: unknown) => void;
}) {
  const queue = props.view.actions.filter((action) => {
    if (action.type === "discount") return action.approval?.decision === "pending" && action.approval.routedToUserId === props.view.me.id;
    return action.status === "pending" && props.view.me.role === "rep";
  });
  return (
    <section data-testid="approvals-tray" className="rounded-3xl bg-card p-4 ring-1 ring-foreground/10">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-medium">Approvals</h2>
        <span className="rounded-full bg-[#1c1915] px-2 py-0.5 text-[11px] text-[#f6f1e8]">{queue.length}</span>
      </div>
      {queue.length === 0 && <p className="mt-3 text-sm text-muted-foreground">Nothing is waiting on {props.view.me.name}.</p>}
      <ul className="mt-3 space-y-3">
        {queue.map((action) => (
          <li key={action.id} className="rounded-2xl bg-[#f6f1e8] p-3 text-sm">
            <p className="font-medium capitalize">{action.type.replace("_", " ")}</p>
            {action.type === "discount" && <p className="mt-1">{percent(Number(action.payload.pct))} request</p>}
            {action.type === "discount" && (
              <Button className="mt-2" size="sm" disabled={props.busy} onClick={() => props.onAction(`/api/actions/${action.id}/approve`)}>
                Approve {percent(Number(action.payload.pct))}
              </Button>
            )}
            {action.type === "crm_update" && (
              <Button className="mt-2" size="sm" disabled={props.busy} onClick={() => props.onAction(`/api/actions/${action.id}/approve`, { nextStep: props.nextStep })}>
                Approve CRM update
              </Button>
            )}
            {action.type === "email" && (
              <Button className="mt-2" size="sm" disabled={props.busy} onClick={() => props.onAction(`/api/actions/${action.id}/approve`, { body: props.emailBody })}>
                Approve follow-up
              </Button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function PermissionMap({ view }: { view: DeskView }) {
  const cells = [
    { role: "rep" as const, label: "Rep", value: (row: DeskView["permissionMap"][number]) => row.rep },
    { role: "manager" as const, label: "Manager", value: (row: DeskView["permissionMap"][number]) => row.manager },
    { role: "finance" as const, label: "Finance", value: (row: DeskView["permissionMap"][number]) => row.finance },
  ];
  return (
    <section data-testid="permission-map" className="rounded-3xl bg-card p-4 ring-1 ring-foreground/10">
      <h2 className="text-sm font-medium">Permission map</h2>
      <p className="mt-1 text-xs text-muted-foreground">{view.me.name} · limit {percent(view.me.discountLimitPct)}</p>
      <ul className="mt-3 space-y-2">
        {view.permissionMap.map((row) => (
          <li key={row.resource} className={cn("rounded-2xl border border-border/80 p-2", view.pulse && row.resource.startsWith("Discount") && "pulse-row")}>
            <p className="text-xs font-medium">{row.resource}</p>
            <dl className="mt-1 grid grid-cols-3 gap-1 text-[11px]">
              {cells.map((cell) => (
                <div key={cell.role} className={cn("rounded-lg px-1.5 py-1", view.me.role === cell.role && "bg-[#e7f3f0]")}>
                  <dt className="text-muted-foreground">{cell.label}</dt>
                  <dd>{cell.value(row)}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
    </section>
  );
}

function crmReceipt(view: DeskView, action: DeskView["actions"][number]): string {
  const parent = view.actions.find((item) => item.id === action.parentActionId);
  const approver = view.users.find((user) => user.id === parent?.approval?.routedToUserId);
  const kind = approver?.role === "finance" ? "finance" : "manager";
  return `Written to Demo CRM · approved by ${view.me.name} under ${kind} approval by ${approver?.name ?? "the approver"}`;
}

function RecordDrawer({ view, onClose }: { view: DeskView; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-40 bg-black/30" onClick={onClose}>
      <aside data-testid="record-drawer" className="absolute top-0 right-0 h-full w-full max-w-md overflow-y-auto bg-[#fbf7f0] p-5 shadow-xl" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl">Record</h2>
          <Button variant="outline" onClick={onClose}>Close</Button>
        </div>
        <SourceChip name="Demo CRM" />
        {view.deal && (
          <dl className="mt-4 space-y-2 text-sm">
            <div className="rounded-xl bg-[#e7f3f0] px-3 py-2"><dt>Stage</dt><dd className="font-medium">{view.deal.stage}</dd></div>
            <div className="rounded-xl bg-[#e7f3f0] px-3 py-2"><dt>ACV</dt><dd className="font-medium">{money(view.deal.amountACV)}</dd></div>
            <div className="rounded-xl px-3 py-2"><dt>TCV</dt><dd>{money(view.deal.tcv)}</dd></div>
            <div className="rounded-xl px-3 py-2"><dt>Next step</dt><dd>{view.deal.nextStep}</dd></div>
          </dl>
        )}
        <h3 className="mt-6 text-sm font-medium">Demo outbox</h3>
        {view.outbox.length === 0 && <p className="mt-2 text-sm text-muted-foreground">Nothing queued.</p>}
        {view.outbox.map((item) => (
          <article key={item.id} data-testid="outbox-not-sent" className="mt-2 rounded-2xl bg-white p-3 text-sm ring-1 ring-foreground/10">
            <p className="text-[11px] tracking-[0.14em] text-[#8a5a2b] uppercase">Not sent</p>
            <p className="mt-1 font-medium">{item.subject}</p>
            <p className="text-muted-foreground">{item.to}</p>
          </article>
        ))}
        <h3 className="mt-6 text-sm font-medium">Audit</h3>
        <ul className="mt-2 space-y-2">
          {[...view.audit].reverse().map((event) => (
            <li key={event.id} className="rounded-2xl bg-white px-3 py-2 text-xs ring-1 ring-foreground/10">
              <span className="tracking-[0.12em] uppercase">{event.action}</span>
              <span className="ml-2 text-muted-foreground">{event.authority}</span>
              {event.inputSource && (
                <span className="ml-2 uppercase">{event.inputSource === "voice" ? "Voice" : "Typed"}</span>
              )}
              <p className="mt-1">{event.actor} · {event.role} · {when(event.timestamp)}</p>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}

function ChatPane({
  messages,
  busy,
  prompt,
  onPrompt,
  onSend,
  onVoice,
}: {
  messages: { role: "user" | "assistant"; text: string }[];
  busy: boolean;
  prompt: string;
  onPrompt: (value: string) => void;
  onSend: () => void;
  onVoice: (text: string) => void;
}) {
  return (
    <section data-testid="chat-pane" className="rounded-3xl bg-card p-4 ring-1 ring-foreground/10">
      <h2 className="font-display text-2xl">Chat</h2>
      <p className="text-sm text-muted-foreground">Same agent route, tools, and approval endpoints as the workspace.</p>
      <div className="mt-4 space-y-3">
        {messages.length === 0 && <p className="text-sm">Run the same Acme prompt. Approvals stay on the right.</p>}
        {messages.map((message, index) => (
          <div key={`${message.role}-${index}`} className={message.role === "user" ? "ml-10 rounded-2xl bg-[#1c1915] px-3 py-2 text-sm text-[#f6f1e8]" : "mr-10 rounded-2xl bg-[#f6f1e8] px-3 py-2 text-sm"}>
            {message.text}
          </div>
        ))}
      </div>
      <form className="mt-4" onSubmit={(event) => { event.preventDefault(); onSend(); }}>
        <div className="flex items-start gap-2">
          <Textarea data-testid="chat-input" className="flex-1" value={prompt} onChange={(event) => onPrompt(event.target.value)} />
          <VoiceButton testId="voice-chat" disabled={busy} onTranscript={onPrompt} onSubmit={onVoice} />
        </div>
        <Button className="mt-2" type="submit" data-testid="chat-send" disabled={busy}>Send</Button>
      </form>
    </section>
  );
}

function isBlockNotice(notice: string): boolean {
  return /over your \d|blocked by policy|cannot decide|requires a reason|was refused|above your/i.test(notice);
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-[#f6f1e8] px-3 py-2">
      <p className="text-[11px] tracking-[0.14em] text-muted-foreground uppercase">{label}</p>
      <p className="font-display text-2xl">{value}</p>
    </div>
  );
}

function Diff({ label, before, after }: { label: string; before: string; after: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd>{before} → <span className="font-medium">{after}</span></dd>
    </div>
  );
}
