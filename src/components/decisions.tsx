"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { money, percent } from "@/lib/format";
import type { ApprovalView, DeskView, HumanAction } from "@/lib/types";
import { cn } from "@/lib/utils";

export function Decisions({
  view,
  busy,
  onAction,
}: {
  view: DeskView;
  busy: boolean;
  onAction: (action: HumanAction) => void;
}) {
  const [custom, setCustom] = useState("12");
  const [counter, setCounter] = useState("10");
  const [reason, setReason] = useState("");
  const discount = [...view.approvals].reverse().find((item) => item.kind === "discount");
  const writes = view.approvals.filter((item) => item.kind !== "discount");

  return (
    <section className="flex flex-col gap-3" aria-label="Decisions">
      <div>
        <h2 className="font-display text-2xl tracking-tight">Decisions</h2>
        <p className="text-sm text-muted-foreground">
          Nothing writes until a person approves it. The agent cannot press these.
        </p>
      </div>

      {!discount && view.role === "rep" && (
        <article className="rounded-3xl bg-card p-4 ring-1 ring-foreground/10">
          <p className="text-[11px] tracking-[0.16em] text-muted-foreground uppercase">Open a request</p>
          <p className="mt-2 text-sm leading-relaxed">
            Dana needs 12% to match Fleetio before Friday&apos;s board. Your authority stops at{" "}
            {percent(view.policy.repMax)}.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button disabled={busy} onClick={() => onAction({ type: "request_discount", percent: 12 })}>
              Request 12%
            </Button>
            <div className="flex items-center gap-2">
              <Input
                aria-label="Custom discount percent"
                inputMode="decimal"
                className="w-20"
                value={custom}
                onChange={(event) => setCustom(event.target.value)}
              />
              <Button
                variant="outline"
                disabled={busy}
                onClick={() => onAction({ type: "request_discount", percent: Number(custom) })}
              >
                Request custom
              </Button>
            </div>
          </div>
        </article>
      )}

      {!discount && view.role !== "rep" && (
        <article className="rounded-3xl bg-card p-4 text-sm ring-1 ring-foreground/10">
          No discount is open. Only Jordan Lee can request one.
        </article>
      )}

      {discount && <DiscountCard view={view} discount={discount} busy={busy} counter={counter} setCounter={setCounter} reason={reason} setReason={setReason} onAction={onAction} />}

      {writes.map((approval) => (
        <WriteCard key={approval.id} view={view} approval={approval} busy={busy} onAction={onAction} />
      ))}

      {writes.length === 0 && discount && ["approved", "countered", "rejected"].includes(discount.status) && (
        <p className="text-sm text-muted-foreground">No write is waiting.</p>
      )}
    </section>
  );
}

function DiscountCard({
  view,
  discount,
  busy,
  counter,
  setCounter,
  reason,
  setReason,
  onAction,
}: {
  view: DeskView;
  discount: ApprovalView;
  busy: boolean;
  counter: string;
  setCounter: (value: string) => void;
  reason: string;
  setReason: (value: string) => void;
  onAction: (action: HumanAction) => void;
}) {
  const waiting = discount.status === "escalated" || discount.status === "pending_confirmation";
  const tone =
    discount.status === "escalated"
      ? "border-[#e7b2a6]"
      : discount.status === "rejected"
        ? "border-[#e7b2a6]"
        : discount.status === "pending_confirmation"
          ? "border-[#e4d2a4]"
          : "border-[#b7d7c6]";
  return (
    <article className={cn("rounded-3xl border bg-card p-4", tone)}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] tracking-[0.16em] text-muted-foreground uppercase">Discount</p>
          <h3 className="font-display mt-1 text-3xl tracking-tight">
            {percent(discount.decidedPct ?? discount.requestedPct ?? 0)}
          </h3>
          <p className="text-sm text-muted-foreground">
            Requested {percent(discount.requestedPct ?? 0)}
            {discount.decidedPct != null && discount.decidedPct !== discount.requestedPct
              ? ` · decided ${percent(discount.decidedPct)}`
              : ""}
          </p>
        </div>
        <Stamp status={discount.status} />
      </div>
      {discount.reason && <p className="mt-3 text-sm">Note: {discount.reason}</p>}

      {discount.status === "pending_confirmation" && view.role === "rep" && (
        <Button
          className="mt-4"
          disabled={busy}
          onClick={() => onAction({ type: "confirm_discount", approvalId: discount.id })}
        >
          Confirm {percent(discount.requestedPct ?? 0)}
        </Button>
      )}
      {discount.status === "pending_confirmation" && view.role !== "rep" && (
        <p className="mt-3 text-sm">Waiting for Jordan Lee to confirm. You cannot confirm it for them.</p>
      )}
      {discount.status === "escalated" && view.role === "manager" && (
        <div className="mt-4 space-y-3">
          <Textarea
            aria-label="Decision note"
            placeholder="Optional note for the audit log"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            <Button
              disabled={busy}
              onClick={() =>
                onAction({
                  type: "decide_discount",
                  approvalId: discount.id,
                  decision: "approve",
                  reason,
                })
              }
            >
              Approve {percent(discount.requestedPct ?? 0)}
            </Button>
            <Button
              variant="outline"
              disabled={busy}
              onClick={() =>
                onAction({
                  type: "decide_discount",
                  approvalId: discount.id,
                  decision: "reject",
                  reason,
                })
              }
            >
              Reject
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Input
              aria-label="Counter percent"
              className="w-20"
              inputMode="decimal"
              value={counter}
              onChange={(event) => setCounter(event.target.value)}
            />
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() =>
                onAction({
                  type: "decide_discount",
                  approvalId: discount.id,
                  decision: "counter",
                  counterPct: Number(counter),
                  reason,
                })
              }
            >
              Counter
            </Button>
            <span className="text-xs text-muted-foreground">Your ceiling is {percent(view.policy.managerMax)}.</span>
          </div>
        </div>
      )}
      {discount.status === "escalated" && view.role !== "manager" && (
        <p className="mt-3 text-sm">
          Waiting on Priya Shah. {view.actor.name} cannot decide this, and neither can the agent.
        </p>
      )}
      {!waiting && (
        <p className="mt-3 text-sm text-muted-foreground">
          The price on the record changes only if the CRM card below is approved.
        </p>
      )}
    </article>
  );
}

function WriteCard({
  view,
  approval,
  busy,
  onAction,
}: {
  view: DeskView;
  approval: ApprovalView;
  busy: boolean;
  onAction: (action: HumanAction) => void;
}) {
  const pending = approval.status === "pending_approval";
  const canDecide = view.role === "manager" && pending;
  return (
    <article className="rounded-3xl bg-card p-4 ring-1 ring-foreground/10">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] tracking-[0.16em] text-muted-foreground uppercase">
            {approval.kind === "crm_update" ? "Demo CRM update" : "Follow-up draft"}
          </p>
          <h3 className="mt-1 text-base font-medium">
            {approval.kind === "crm_update" ? "Write the opportunity" : "File the email"}
          </h3>
        </div>
        <Stamp status={approval.status} />
      </div>
      {approval.kind === "crm_update" && approval.patch && (
        <dl className="mt-3 space-y-1 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">Discount</dt>
            <dd>
              {percent(approval.patch.previousDiscountPct)} → {percent(approval.patch.discountPct)}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">Net</dt>
            <dd>{money(approval.patch.netAmount)}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">Stage</dt>
            <dd>
              {approval.patch.previousStage} → {approval.patch.stage}
            </dd>
          </div>
        </dl>
      )}
      {approval.kind === "followup" && approval.draft && (
        <div className="mt-3 rounded-2xl bg-[#fffdf8] px-4 py-3 shadow-inner ring-1 ring-[#eadfce]">
          <p className="text-xs text-muted-foreground">To {approval.draft.to}</p>
          <p className="font-display mt-1 text-lg leading-snug">{approval.draft.subject}</p>
          <pre className="mt-2 font-sans text-sm leading-relaxed whitespace-pre-wrap">{approval.draft.body}</pre>
        </div>
      )}
      {approval.summary && approval.kind === "crm_update" && (
        <p className="mt-3 text-sm text-muted-foreground">{approval.summary}</p>
      )}
      {canDecide && (
        <div className="mt-4 flex flex-wrap gap-2">
          <Button disabled={busy} onClick={() => onAction({ type: "decide_write", approvalId: approval.id, decision: "approve" })}>
            {approval.kind === "crm_update" ? "Approve CRM update" : "Approve follow-up"}
          </Button>
          <Button
            variant="outline"
            disabled={busy}
            onClick={() => onAction({ type: "decide_write", approvalId: approval.id, decision: "reject" })}
          >
            Reject
          </Button>
        </div>
      )}
      {pending && view.role !== "manager" && (
        <p className="mt-3 text-sm">Only Priya Shah can release this. It has not been applied.</p>
      )}
      {approval.status === "applied" && approval.kind === "followup" && (
        <p className="mt-3 text-sm text-[#1d6b45]">In the outbox. Not sent.</p>
      )}
    </article>
  );
}

function Stamp({ status }: { status: string }) {
  const label = status.replaceAll("_", " ");
  const tone =
    status === "escalated" || status === "rejected"
      ? "text-[#8f2d1f] border-[#e7b2a6]"
      : status === "pending_approval" || status === "pending_confirmation"
        ? "text-[#8a5a12] border-[#e4d2a4]"
        : "text-[#1d6b45] border-[#b7d7c6]";
  return (
    <span className={cn("rounded-full border px-2 py-1 text-[10px] tracking-[0.14em] uppercase", tone)}>
      {label}
    </span>
  );
}
