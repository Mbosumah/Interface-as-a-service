"use client";

import { money, percent } from "@/lib/format";
import type { DeskView } from "@/lib/types";
import { cn } from "@/lib/utils";

export function Dossier({
  view,
  part = "all",
}: {
  view: DeskView;
  part?: "all" | "story" | "record";
}) {
  const discount = [...view.approvals].reverse().find((item) => item.kind === "discount");
  const requested = discount && !["rejected"].includes(discount.status) ? discount.requestedPct : undefined;
  const blocked = discount?.blocked && discount.status === "escalated";
  const hidden = view.deal.fields.filter((field) =>
    ["account", "name", "owner", "manager", "products"].includes(field.key) ? false : true,
  );

  const story = (
    <>
      <div className="rounded-3xl bg-card p-5 shadow-[0_16px_40px_-28px_rgba(40,30,15,0.7)] ring-1 ring-foreground/10">
        <p className="text-[11px] tracking-[0.18em] text-[#8a5a2b] uppercase">Demo CRM · {view.deal.account}</p>
        <h1 className="font-display mt-2 text-4xl leading-[1.05] tracking-tight text-[#1c1915]">
          {view.deal.name}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {view.deal.stage} · Close {view.deal.closeDate} · Against {view.deal.competitor}
        </p>
        <div className="mt-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-display text-4xl tracking-tight">{money(view.deal.netAmount)}</p>
            <p className="text-sm text-muted-foreground">
              Net at {percent(view.deal.discountPct)} · List {money(view.deal.listAmount)}
            </p>
          </div>
          <p className="max-w-[16rem] text-right text-xs text-muted-foreground">
            Buyer {view.deal.buyer}
            <br />
            {view.deal.buyerEmail}
          </p>
        </div>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
          {view.deal.products.map((product) => (
            <li key={product.sku} className="rounded-2xl bg-[#f6f1e8] px-3 py-2 text-sm">
              <span className="block font-medium">
                {product.qty} × {product.name}
              </span>
              <span className="text-muted-foreground">
                {money(product.unitList)} list · {money(product.extended)} extended
              </span>
            </li>
          ))}
        </ul>
        <AuthorityBar
          repMax={view.policy.repMax}
          managerMax={view.policy.managerMax}
          requested={requested}
          applied={view.deal.discountPct}
        />
      </div>

      {blocked && (
        <div className="rounded-2xl border border-[#e7b2a6] bg-[#fbe8e2] px-4 py-3" role="status">
          <p className="text-[11px] font-semibold tracking-[0.16em] text-[#8f2d1f] uppercase">
            Blocked · escalated
          </p>
          <p className="mt-1 text-sm leading-relaxed text-[#3d241e]">
            {discount?.blockReason} Escalated to {view.deal.manager}. The CRM still shows{" "}
            {percent(view.deal.discountPct)}, and the outbox is untouched.
          </p>
        </div>
      )}

      {view.role === "finance" && (
        <div className="rounded-2xl border border-[#c9d0e4] bg-[#eef1f8] px-4 py-3 text-sm text-[#24304a]">
          Finance can see cost, margin dollars, credit, and the internal note. Finance cannot request
          or decide a discount, and the agent is not given those tools.
        </div>
      )}
    </>
  );

  const record = (
      <div className="rounded-3xl bg-card p-4 ring-1 ring-foreground/10">
        <div className="mb-2 flex items-baseline justify-between px-1">
          <h2 className="text-sm font-medium">Record</h2>
          <p className="text-[11px] text-muted-foreground">
            {view.deal.fields.filter((field) => field.redacted).length} fields withheld for {view.actor.title}
          </p>
        </div>
        <div className="divide-y divide-border/80">
          {hidden.map((field) => (
            <div
              key={field.key}
              className={cn(
                "grid gap-1 px-2 py-2.5 sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] sm:items-baseline",
                field.redacted && "hatch rounded-lg",
              )}
            >
              <div>
                <p className="text-[11px] tracking-[0.12em] text-muted-foreground uppercase">{field.label}</p>
                {field.redacted && (
                  <p className="text-[11px] text-muted-foreground">Visible to {field.audience}</p>
                )}
              </div>
              <p className={cn("text-sm", field.redacted ? "text-muted-foreground italic" : "font-medium")}>
                {field.redacted ? "Withheld on the server" : field.value}
              </p>
            </div>
          ))}
        </div>
      </div>
  );

  return (
    <section className="flex flex-col gap-4" aria-label="Opportunity record">
      {part !== "record" && story}
      {part !== "story" && record}
    </section>
  );
}

function AuthorityBar({
  repMax,
  managerMax,
  requested,
  applied,
}: {
  repMax: number;
  managerMax: number;
  requested?: number;
  applied: number;
}) {
  const scale = 24;
  const at = (value: number) => `${Math.min(100, (value / scale) * 100)}%`;
  return (
    <div className="mt-5">
      <div className="relative h-2 rounded-full bg-[#efe4d4]">
        <div className="absolute inset-y-0 left-0 rounded-full bg-[#0f6e62]" style={{ width: at(repMax) }} />
        <div
          className="absolute inset-y-0 bg-[#c48a2a]"
          style={{ left: at(repMax), width: at(managerMax - repMax) }}
        />
        <span
          className="absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#1c1915] bg-white"
          style={{ left: at(requested ?? applied) }}
          title={requested ? `Requested ${requested}%` : `Applied ${applied}%`}
        />
      </div>
      <div className="mt-2 flex justify-between text-[11px] text-muted-foreground">
        <span>0%</span>
        <span>Rep {repMax}%</span>
        <span>Manager {managerMax}%</span>
        <span>{scale}%</span>
      </div>
    </div>
  );
}
