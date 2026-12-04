"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { DeskHeader } from "@/components/desk-header";
import { buttonVariants } from "@/components/ui/button";
import { when } from "@/lib/format";
import type { DeskView, Role } from "@/lib/types";

export function MetricsPage() {
  const [role, setRole] = useState<Role>("rep");
  const [view, setView] = useState<DeskView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedRole = sessionStorage.getItem("iaas-role");
    const savedToken = sessionStorage.getItem("iaas-token");
    const initialRole: Role =
      savedRole === "manager" || savedRole === "finance" ? savedRole : "rep";
    setRole(initialRole);
    if (!savedToken) {
      setLoading(false);
      return;
    }
    void (async () => {
      try {
        const response = await fetch(`/api/session?role=${initialRole}`, {
          headers: { "x-state-token": savedToken },
        });
        const data = (await response.json()) as {
          ok: boolean;
          error?: string;
          view?: DeskView;
          token?: string;
        };
        if (!data.ok || !data.view || !data.token) {
          setError(data.error ?? "Metrics could not be loaded.");
        } else {
          sessionStorage.setItem("iaas-token", data.token);
          setView(data.view);
        }
      } catch {
        setError("Metrics could not be loaded.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const metrics = view?.metrics;
  const maxRole = Math.max(1, ...(metrics?.byRole.map((item) => item.count) ?? [1]));

  return (
    <div className="min-h-screen">
      <DeskHeader role={role} view={view} />
      <main className="mx-auto flex max-w-[1440px] flex-col gap-4 px-4 py-6 lg:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] tracking-[0.16em] text-muted-foreground uppercase">Audit derived</p>
            <h1 className="font-display text-4xl tracking-tight">Desk metrics</h1>
            <p className="mt-1 max-w-xl text-sm text-muted-foreground">
              Counts come from the same audit log as the deal desk in this browser tab. Nothing here is a hidden value.
            </p>
          </div>
          <Link href="/" className={buttonVariants({ variant: "outline" })}>
            Back to the desk
          </Link>
        </div>
        {loading && <div className="h-40 animate-pulse rounded-3xl bg-card ring-1 ring-foreground/10" />}
        {!loading && !view && (
          <div className="rounded-3xl bg-card p-6 ring-1 ring-foreground/10">
            <p className="text-sm">
              {error ??
                "Open the deal desk first. Metrics are computed from its audit log, which lives in this browser tab."}
            </p>
          </div>
        )}
        {metrics && (
          <>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Stat label="Tool calls" value={metrics.toolCalls} detail="Role-scoped reads and requests" />
              <Stat label="Denials" value={metrics.denials} detail="Refused tools and agent self-approval" />
              <Stat label="Redactions" value={metrics.redactions} detail="Reads that withheld fields" />
              <Stat label="Writes applied" value={metrics.writesApplied} detail="CRM updates and filed drafts" />
            </div>
            <section className="rounded-3xl bg-card p-4 ring-1 ring-foreground/10">
              <h2 className="text-sm font-medium">Funnel</h2>
              <ol className="mt-3 grid gap-3 sm:grid-cols-5">
                {metrics.funnel.map((step) => (
                  <li key={step.label} className="rounded-2xl bg-[#f6f1e8] p-3">
                    <p className="font-display text-3xl">{step.value}</p>
                    <p className="text-sm font-medium">{step.label}</p>
                    <p className="text-xs text-muted-foreground">{step.detail}</p>
                  </li>
                ))}
              </ol>
            </section>
            <section className="rounded-3xl bg-card p-4 ring-1 ring-foreground/10">
              <h2 className="text-sm font-medium">Audit events by role</h2>
              <ul className="mt-3 space-y-2">
                {metrics.byRole.map((item) => (
                  <li key={item.role} className="grid grid-cols-[8rem_1fr_2rem] items-center gap-3 text-sm">
                    <span>{item.label.split(" ")[0]}</span>
                    <span className="h-2 rounded-full bg-[#efe4d4]">
                      <span
                        className="block h-2 rounded-full bg-[#0f6e62]"
                        style={{ width: `${(item.count / maxRole) * 100}%` }}
                      />
                    </span>
                    <span className="text-right">{item.count}</span>
                  </li>
                ))}
              </ul>
            </section>
            <section className="rounded-3xl bg-card p-4 ring-1 ring-foreground/10">
              <h2 className="text-sm font-medium">Latest audit</h2>
              {metrics.recent.length === 0 ? (
                <p className="mt-2 text-sm text-muted-foreground">No events yet.</p>
              ) : (
                <ul className="mt-3 divide-y divide-border">
                  {metrics.recent.map((event) => (
                    <li key={event.id} className="py-2 text-sm">
                      <span className="text-[11px] tracking-[0.12em] uppercase">{event.outcome}</span>
                      <span className="ml-2 text-muted-foreground">{when(event.at)}</span>
                      <p>{event.detail}</p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}

function Stat({ label, value, detail }: { label: string; value: number; detail: string }) {
  return (
    <div className="rounded-3xl bg-card p-4 ring-1 ring-foreground/10">
      <p className="text-[11px] tracking-[0.14em] text-muted-foreground uppercase">{label}</p>
      <p className="font-display mt-1 text-4xl">{value}</p>
      <p className="text-xs text-muted-foreground">{detail}</p>
    </div>
  );
}
