import type { DeskState, User } from "@/lib/domain";
import {
  PERMISSION_ROWS,
  buildCase,
  presentOpportunity,
  pricingOptions,
  toolsForRole,
  visibleAudit,
  visibleOutbox,
} from "@/lib/engine";
import { runtimeInfo } from "@/lib/models";
import { heroOpportunity, userById } from "@/lib/store";

export function presentDesk(state: DeskState, user: User) {
  const opportunity = heroOpportunity(state);
  const account = state.accounts.find((item) => item.id === opportunity.accountId);
  const note = state.callNotes.find((item) => item.id === "note-acme");
  const revealed = new Set(state.revealed);
  const deal = revealed.has("deal") ? presentOpportunity(state, user) : null;
  const pricing = revealed.has("pricing") ? pricingOptions(state, user) : null;
  const approvalCase = revealed.has("case") ? buildCase(state, user) : null;
  const manager = state.users.find((item) => item.role === "manager");
  const openDiscount = [...state.actions].reverse().find((item) => item.type === "discount");
  return {
    me: {
      id: user.id,
      name: user.name,
      role: user.role,
      title: user.title,
      discountLimitPct: user.discountLimitPct,
    },
    users: state.users.map((item) => ({
      id: item.id,
      name: item.name,
      role: item.role,
      title: item.title,
      discountLimitPct: item.discountLimitPct,
    })),
    runtime: runtimeInfo(),
    tools: toolsForRole(user.role),
    suggestedPrompt: "Handle Acme's discount request from today's call.",
    meeting: {
      account: account?.name ?? "Acme Logistics",
      title: opportunity.name,
      endedAt: note?.endedAt ?? "2:32 PM",
      date: note?.date ?? "2026-12-04",
    },
    otherAccounts: state.accounts
      .filter((item) => item.id !== account?.id)
      .map((item) => ({
        name: item.name,
        stage: state.opportunities.find((opp) => opp.accountId === item.id)?.stage ?? "",
      })),
    revealed: state.revealed,
    deal,
    notes: revealed.has("notes")
      ? {
          ...note,
          source: { adapterId: "demo-notes", displayName: "Demo Notes", simulated: true },
        }
      : null,
    pricing,
    approvalCase,
    actions: state.actions.map((action) => ({
      ...action,
      routedTo: state.approvals.find((item) => item.actionId === action.id)?.routedToUserId ?? null,
      approval: state.approvals.find((item) => item.actionId === action.id) ?? null,
    })),
    outbox: visibleOutbox(state, user),
    audit: visibleAudit(state, user),
    timeline: state.timeline,
    metrics: state.metrics,
    permissionMap: PERMISSION_ROWS,
    lastMessage: state.lastMessage,
    pulse: openDiscount?.status === "escalated",
    managerName: manager?.name ?? "Dana Cole",
  };
}

export function findUser(state: DeskState, id: string | null): User | undefined {
  if (!id) return undefined;
  return userById(state, id) ?? state.users.find((user) => user.role === id);
}
