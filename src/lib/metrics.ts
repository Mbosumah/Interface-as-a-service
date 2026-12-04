import { ACTORS, ROLES } from "@/lib/policy";
import type { AppState, Metrics } from "@/lib/types";

export function computeMetrics(state: AppState): Metrics {
  const events = state.audit;
  const discounts = state.approvals.filter((item) => item.kind === "discount");
  const blocked = discounts.filter((item) => item.kind === "discount" && item.blocked).length;
  const decided = discounts.filter((item) =>
    ["approved", "countered", "rejected"].includes(item.status),
  ).length;
  const crmApplied = state.approvals.filter(
    (item) => item.kind === "crm_update" && item.status === "applied",
  ).length;
  const toolCounts = new Map<string, number>();
  for (const event of events) {
    if (!event.tool) continue;
    toolCounts.set(event.tool, (toolCounts.get(event.tool) ?? 0) + 1);
  }
  return {
    toolCalls: events.filter((event) => event.tool).length,
    denials: events.filter((event) => event.outcome === "denied" || event.outcome === "refused")
      .length,
    redactions: events.filter((event) => event.outcome === "redacted").length,
    blocks: events.filter((event) => event.outcome === "blocked").length,
    escalations: events.filter((event) => event.outcome === "escalated").length,
    decisions: events.filter((event) =>
      event.outcome === "approved" || event.outcome === "countered",
    ).length,
    rejections: events.filter((event) => event.outcome === "rejected").length,
    writesApplied: events.filter((event) => event.outcome === "applied").length,
    byRole: ROLES.map((role) => ({
      role,
      label: ACTORS[role].name,
      count: events.filter((event) => event.role === role).length,
    })),
    byTool: [...toolCounts.entries()]
      .map(([tool, count]) => ({ tool, count }))
      .sort((a, b) => b.count - a.count),
    recent: [...events].slice(-8).reverse(),
    funnel: [
      {
        label: "Discount requests",
        value: discounts.length,
        detail: "Opened by the rep, never auto-applied",
      },
      {
        label: "Blocked",
        value: blocked,
        detail: "Over the rep's 10% authority",
      },
      {
        label: "Decided",
        value: decided,
        detail: "Approved, countered, or rejected by a person",
      },
      {
        label: "CRM writes applied",
        value: crmApplied,
        detail: "Only after a separate approval",
      },
      {
        label: "Follow-ups in outbox",
        value: state.outbox.length,
        detail: "Approved drafts. None are sent.",
      },
    ],
  };
}
