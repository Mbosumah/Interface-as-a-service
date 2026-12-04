"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { when } from "@/lib/format";
import { money, percent } from "@/lib/format";
import { ROLES } from "@/lib/policy";
import type { DeskView, Role } from "@/lib/types";
import { cn } from "@/lib/utils";

export function Systems({ view }: { view: DeskView }) {
  const [tab, setTab] = useState("clearance");
  return (
    <section className="flex min-h-0 flex-col gap-3" aria-label="Connected systems">
      <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-2xl tracking-tight">The layer</h2>
          <p className="text-sm text-muted-foreground">Same tools the agent is allowed to call.</p>
        </div>
        <AgentPreview view={view} />
      </div>
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="w-full flex-wrap">
          <TabsTrigger value="clearance">Clearance</TabsTrigger>
          <TabsTrigger value="notes">Call notes</TabsTrigger>
          <TabsTrigger value="pricing">Pricing</TabsTrigger>
          <TabsTrigger value="outbox">Outbox</TabsTrigger>
          <TabsTrigger value="audit">Audit</TabsTrigger>
        </TabsList>
        <TabsContent value="clearance" className="pt-3">
          <PermissionMap view={view} />
        </TabsContent>
        <TabsContent value="notes" className="space-y-3 pt-3">
          {view.notes.map((note) => (
            <article key={note.id} className="rounded-2xl bg-card p-3 ring-1 ring-foreground/10">
              <p className="text-[11px] tracking-wide text-muted-foreground uppercase">
                {note.author} · {when(note.at)}
              </p>
              <h3 className="mt-1 text-sm font-medium">{note.title}</h3>
              <p className="mt-1 text-sm leading-relaxed">{note.body}</p>
            </article>
          ))}
        </TabsContent>
        <TabsContent value="pricing" className="pt-3">
          <PricingCard view={view} />
        </TabsContent>
        <TabsContent value="outbox" className="pt-3">
          {view.outbox.length === 0 ? (
            <p className="rounded-2xl bg-card p-4 text-sm text-muted-foreground ring-1 ring-foreground/10">
              The outbox is empty. A follow-up lands here only after someone approves the draft, and it is still unsent.
            </p>
          ) : (
            <ul className="space-y-3">
              {view.outbox.map((item) => (
                <li key={item.id} className="rounded-2xl bg-card p-3 ring-1 ring-foreground/10">
                  <p className="text-[11px] tracking-[0.14em] text-[#1d6b45] uppercase">Approved · not sent</p>
                  <p className="mt-1 text-sm font-medium">{item.subject}</p>
                  <p className="text-xs text-muted-foreground">To {item.to}</p>
                </li>
              ))}
            </ul>
          )}
        </TabsContent>
        <TabsContent value="audit" className="pt-3">
          <AuditList view={view} />
        </TabsContent>
      </Tabs>
    </section>
  );
}

function PermissionMap({ view }: { view: DeskView }) {
  return (
    <div className="space-y-4">
      <Matrix
        title="Tools the agent receives"
        rows={view.permissions.tools.map((tool) => ({
          name: tool.name,
          roles: tool.roles,
        }))}
        current={view.role}
      />
      <Matrix
        title="Human actions, never given to the agent"
        rows={view.permissions.actions.map((action) => ({
          name: action.name,
          roles: action.roles,
        }))}
        current={view.role}
      />
      <Matrix
        title="Fields"
        rows={view.permissions.fields.map((field) => ({
          name: field.label,
          roles: field.roles,
        }))}
        current={view.role}
      />
    </div>
  );
}

function Matrix({
  title,
  rows,
  current,
}: {
  title: string;
  rows: { name: string; roles: Role[] }[];
  current: Role;
}) {
  return (
    <div className="overflow-x-auto rounded-2xl bg-card ring-1 ring-foreground/10">
      <p className="px-3 pt-3 text-[11px] tracking-[0.14em] text-muted-foreground uppercase">{title}</p>
      <table className="mt-1 w-full text-left text-xs">
        <thead>
          <tr className="text-muted-foreground">
            <th className="px-3 py-2 font-medium">Name</th>
            {ROLES.map((role) => (
              <th
                key={role}
                className={cn("px-2 py-2 font-medium capitalize", role === current && "text-[#0f6e62]")}
              >
                {role}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.name} className="border-t border-border/70">
              <td className="px-3 py-1.5 font-mono text-[11px]">{row.name}</td>
              {ROLES.map((role) => {
                const allowed = row.roles.includes(role);
                return (
                  <td
                    key={role}
                    className={cn("px-2 py-1.5", role === current && "bg-[#e7f3f0]")}
                  >
                    <span className={allowed ? "text-[#0f6e62]" : "text-muted-foreground"}>
                      {allowed ? "Yes" : "No"}
                    </span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PricingCard({ view }: { view: DeskView }) {
  const pricing = view.pricing;
  return (
    <div className="rounded-2xl bg-card p-4 ring-1 ring-foreground/10">
      <p className="text-[11px] tracking-[0.14em] text-muted-foreground uppercase">
        Headless pricing API · quote at {percent(pricing.quotedPct)}
      </p>
      <p className="font-display mt-2 text-3xl">{money(pricing.netAmount)}</p>
      <p className="text-sm text-muted-foreground">
        {pricing.withinAuthority ? "Inside" : "Outside"} {view.actor.title.toLowerCase()} authority of{" "}
        {percent(pricing.authorityMax)}.
      </p>
      <dl className="mt-3 space-y-2 text-sm">
        <PriceRow label="Gross margin" value={pricing.marginPct == null ? null : percent(pricing.marginPct)} />
        <PriceRow label="Margin floor" value={pricing.marginFloor == null ? null : percent(pricing.marginFloor)} />
        <PriceRow label="Unit cost" value={pricing.unitCost == null ? null : money(pricing.unitCost)} />
        <PriceRow
          label="Margin dollars"
          value={pricing.marginDollars == null ? null : money(pricing.marginDollars)}
        />
      </dl>
      {pricing.belowFloor && (
        <p className="mt-3 text-sm text-[#8a5a12]">This quote sits under the margin floor.</p>
      )}
    </div>
  );
}

function PriceRow({ label, value }: { label: string; value: string | null }) {
  return (
    <div className={cn("flex items-center justify-between gap-3 rounded-lg px-2 py-1", value == null && "hatch")}>
      <dt>{label}</dt>
      <dd className={value == null ? "text-muted-foreground italic" : "font-medium"}>
        {value ?? "Withheld"}
      </dd>
    </div>
  );
}

function AuditList({ view }: { view: DeskView }) {
  const events = [...view.audit].reverse();
  if (events.length === 0) {
    return (
      <p className="rounded-2xl bg-card p-4 text-sm text-muted-foreground ring-1 ring-foreground/10">
        No events yet. A request, a denial, or a role-scoped read will land here.
      </p>
    );
  }
  return (
    <ol className="space-y-2">
      {events.map((event) => (
        <li key={event.id} className="rounded-2xl bg-card px-3 py-2 ring-1 ring-foreground/10">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] tracking-[0.12em] uppercase">{event.outcome}</span>
            <span className="text-[11px] text-muted-foreground">{when(event.at)}</span>
          </div>
          <p className="mt-1 text-sm leading-relaxed">{event.detail}</p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {event.actor}
            {event.tool ? ` · ${event.tool}` : ""}
            {event.fields?.length ? ` · withheld ${event.fields.join(", ")}` : ""}
          </p>
        </li>
      ))}
    </ol>
  );
}

function AgentPreview({ view }: { view: DeskView }) {
  const payload = {
    role: view.role,
    actor: view.actor.name,
    tools: view.agentPreview.tools,
    record: view.agentPreview.record,
    redactedFields: view.agentPreview.redactedFields,
  };
  return (
    <Dialog>
      <DialogTrigger
        render={
          <Button variant="outline" size="sm">
            What the agent can see
          </Button>
        }
      />
      <DialogContent className="sm:max-w-xl!">
        <DialogHeader>
          <DialogTitle>Agent context for {view.actor.name}</DialogTitle>
          <DialogDescription>
            This is the tool list and the record returned for this role. Hidden fields are names only.
          </DialogDescription>
        </DialogHeader>
        <pre className="max-h-[50vh] overflow-auto rounded-xl bg-[#1c1915] p-3 text-[11px] leading-relaxed text-[#f6f1e8]">
          {JSON.stringify(payload, null, 2)}
        </pre>
      </DialogContent>
    </Dialog>
  );
}
