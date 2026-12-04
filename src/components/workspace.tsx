"use client";

import { useCallback, useEffect, useState } from "react";

import { ChatPanel, type ChatMessage } from "@/components/chat-panel";
import { Decisions } from "@/components/decisions";
import { DeskHeader } from "@/components/desk-header";
import { Dossier } from "@/components/dossier";
import { Systems } from "@/components/systems";
import { Button } from "@/components/ui/button";
import type { DeskView, HumanAction, Role, ToolTrace } from "@/lib/types";

type Mode = "visual" | "chat";

export function Workspace() {
  const [role, setRole] = useState<Role>("rep");
  const [token, setToken] = useState<string | null>(null);
  const [view, setView] = useState<DeskView | null>(null);
  const [mode, setMode] = useState<Mode>("visual");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const remember = useCallback((nextRole: Role, nextToken: string, nextView: DeskView) => {
    sessionStorage.setItem("iaas-token", nextToken);
    sessionStorage.setItem("iaas-role", nextRole);
    setToken(nextToken);
    setView(nextView);
    setRole(nextRole);
  }, []);

  const refresh = useCallback(
    async (nextRole: Role, nextToken: string | null, reset: boolean) => {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch(`/api/session?role=${nextRole}${reset ? "&reset=1" : ""}`, {
          headers: nextToken && !reset ? { "x-state-token": nextToken } : {},
        });
        const data = (await response.json()) as {
          ok: boolean;
          error?: string;
          token?: string;
          view?: DeskView;
        };
        if (!data.ok || !data.token || !data.view) {
          setError(data.error ?? "The desk could not be loaded.");
          setLoading(false);
          return;
        }
        remember(nextRole, data.token, data.view);
        if (reset) {
          setMessages([]);
          setNotice("Demo reset to the Acme Logistics opening state.");
        }
      } catch {
        setError("The desk could not be loaded.");
      } finally {
        setLoading(false);
      }
    },
    [remember],
  );

  useEffect(() => {
    const savedRole = sessionStorage.getItem("iaas-role");
    const savedToken = sessionStorage.getItem("iaas-token");
    const savedMode = sessionStorage.getItem("iaas-mode");
    const initialRole: Role =
      savedRole === "manager" || savedRole === "finance" ? savedRole : "rep";
    if (savedMode === "chat" || savedMode === "visual") setMode(savedMode);
    void refresh(initialRole, savedToken, false);
  }, [refresh]);

  function changeMode(next: Mode) {
    setMode(next);
    sessionStorage.setItem("iaas-mode", next);
  }

  async function act(action: HumanAction) {
    if (!token) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/actions", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-state-token": token,
        },
        body: JSON.stringify({ role, action }),
      });
      const data = (await response.json()) as {
        ok: boolean;
        error?: string;
        message?: string;
        token?: string;
        view?: DeskView;
      };
      if (data.token && data.view) remember(role, data.token, data.view);
      if (!data.ok) setError(data.error ?? "That action was refused.");
      else setNotice(data.message ?? null);
    } catch {
      setError("The action could not be completed.");
    } finally {
      setBusy(false);
    }
  }

  async function send(text: string) {
    if (!token) return;
    const userMessage: ChatMessage = { id: `user-${Date.now()}`, role: "user", text };
    setMessages((current) => [...current, userMessage]);
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-state-token": token,
        },
        body: JSON.stringify({ role, message: text }),
      });
      const data = (await response.json()) as {
        ok: boolean;
        error?: string;
        text?: string;
        trace?: ToolTrace[];
        token?: string;
        view?: DeskView;
      };
      if (data.token && data.view) remember(role, data.token, data.view);
      if (!data.ok) {
        setError(data.error ?? "The agent failed.");
        setMessages((current) => [
          ...current,
          {
            id: `err-${Date.now()}`,
            role: "assistant",
            text: data.error ?? "The agent failed.",
          },
        ]);
      } else {
        setMessages((current) => [
          ...current,
          {
            id: `assistant-${Date.now()}`,
            role: "assistant",
            text: data.text ?? "",
            trace: data.trace,
          },
        ]);
      }
    } catch {
      setError("The agent could not be reached.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen">
      <DeskHeader
        role={role}
        view={view}
        mode={mode}
        busy={busy || loading}
        onRole={(next) => {
          setRole(next);
          setMessages([]);
          setNotice(null);
          void refresh(next, token, false);
        }}
        onMode={changeMode}
        onReset={() => {
          setNotice(null);
          void refresh(role, null, true);
        }}
      />
      <main className="mx-auto flex max-w-[1440px] flex-col gap-4 px-4 py-4 lg:px-6">
        {view && <Coach view={view} />}
        {error && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e7b2a6] bg-[#fbe8e2] px-4 py-3 text-sm" role="alert">
            <p>{error}</p>
            <Button variant="outline" size="sm" onClick={() => void refresh(role, null, true)}>
              Reset demo
            </Button>
          </div>
        )}
        {notice && !error && (
          <p
            className={
              /blocked|above your|exceeds|refus/i.test(notice)
                ? "rounded-2xl border border-[#e7b2a6] bg-[#fbe8e2] px-4 py-3 text-sm text-[#3d241e]"
                : "rounded-2xl bg-[#e7f3f0] px-4 py-3 text-sm text-[#143f38]"
            }
            role="status"
          >
            {notice}
          </p>
        )}
        {loading && !view && <DeskSkeleton />}
        {view && mode === "visual" && (
          <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1.15fr)_minmax(280px,0.9fr)_minmax(280px,0.95fr)]">
            <div className="xl:col-start-1 xl:row-start-1">
              <Dossier view={view} part="story" />
            </div>
            <div className="xl:col-start-2 xl:row-start-1 xl:row-span-2">
              <Decisions view={view} busy={busy} onAction={(action) => void act(action)} />
            </div>
            <div className="xl:col-start-1 xl:row-start-2">
              <Dossier view={view} part="record" />
            </div>
            <div className="xl:col-start-3 xl:row-start-1 xl:row-span-2">
              <Systems view={view} />
            </div>
          </div>
        )}
        {view && mode === "chat" && (
          <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(280px,0.8fr)]">
            <ChatPanel messages={messages} busy={busy} onSend={(text) => void send(text)} />
            <div className="space-y-4">
              <Decisions view={view} busy={busy} onAction={(action) => void act(action)} />
              <Systems view={view} />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function Coach({ view }: { view: DeskView }) {
  const discount = [...view.approvals].reverse().find((item) => item.kind === "discount");
  const crm = view.approvals.find((item) => item.kind === "crm_update");
  const follow = view.approvals.find((item) => item.kind === "followup");
  const decided = Boolean(discount && ["approved", "countered", "rejected"].includes(discount.status));
  const refused = view.audit.some((event) => event.outcome === "refused");
  const steps = [
    { label: "Request 12% as Jordan", done: Boolean(discount) },
    { label: "See the block. Nothing is written.", done: Boolean(discount?.blocked) },
    {
      label: "Switch to Priya Shah",
      done: Boolean(discount?.blocked) && (view.role === "manager" || decided),
    },
    { label: "Approve, counter, or reject", done: decided },
    {
      label: "Release or reject the CRM update",
      done: Boolean(crm && crm.status !== "pending_approval") || discount?.status === "rejected",
    },
    {
      label: "Release or reject the follow-up",
      done: Boolean(follow && follow.status !== "pending_approval"),
    },
    { label: "Open Finance and compare the record", done: view.role === "finance" && decided },
    { label: "In Chat, ask the agent to approve it", done: refused },
  ];
  const current = steps.findIndex((step) => !step.done);
  return (
    <div className="rounded-2xl bg-card/90 px-3 py-3 ring-1 ring-foreground/10">
      <p className="px-1 text-[11px] tracking-[0.16em] text-muted-foreground uppercase">
        Demo script {current === -1 ? "· complete" : `· step ${current + 1} of ${steps.length}`}
      </p>
      <ol className="mt-2 flex flex-wrap gap-2">
        {steps.map((step, index) => {
          const active = index === current;
          return (
            <li
              key={step.label}
              className={
                active
                  ? "rounded-full bg-[#1c1915] px-3 py-1 text-xs text-[#f6f1e8]"
                  : step.done
                    ? "rounded-full bg-[#e7f3f0] px-3 py-1 text-xs text-[#143f38]"
                    : "rounded-full bg-[#f6f1e8] px-3 py-1 text-xs text-muted-foreground"
              }
            >
              {index + 1}. {step.label}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function DeskSkeleton() {
  return (
    <div className="grid gap-4 xl:grid-cols-3" aria-hidden>
      {Array.from({ length: 3 }).map((_, index) => (
        <div key={index} className="h-80 animate-pulse rounded-3xl bg-card ring-1 ring-foreground/10" />
      ))}
    </div>
  );
}
