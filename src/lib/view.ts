import { money, percent } from "@/lib/format";
import { computeMetrics } from "@/lib/metrics";
import { openDiscount } from "@/lib/machine";
import {
  ACTION_CATALOG,
  ACTORS,
  FIELD_CATALOG,
  MARGIN_FLOOR,
  MANAGER_AUTHORITY,
  REP_AUTHORITY,
  TOOL_CATALOG,
  actionsForRole,
  audienceLabel,
  authorityFor,
  toolsForRole,
} from "@/lib/policy";
import { fullRecord, pricingView, projectRecord } from "@/lib/project";
import { netAmount } from "@/lib/pricing";
import type { AppState, Approval, ApprovalView, DeskView, Role, RuntimeInfo } from "@/lib/types";

function presentApproval(approval: Approval): ApprovalView {
  if (approval.kind === "discount") {
    return {
      id: approval.id,
      kind: approval.kind,
      status: approval.status,
      requestedPct: approval.requestedPct,
      decidedPct: approval.decidedPct,
      blocked: approval.blocked,
      blockReason: approval.blockReason,
      assignedTo: approval.assignedTo,
      reason: approval.reason,
      createdAt: approval.createdAt,
      decidedAt: approval.decidedAt,
      decidedBy: approval.decidedBy,
    };
  }
  if (approval.kind === "crm_update") {
    return {
      id: approval.id,
      kind: approval.kind,
      status: approval.status,
      summary: approval.summary,
      patch: approval.patch,
      createdAt: approval.createdAt,
      decidedAt: approval.decidedAt,
      decidedBy: approval.decidedBy,
    };
  }
  return {
    id: approval.id,
    kind: approval.kind,
    status: approval.status,
    draft: approval.draft,
    createdAt: approval.createdAt,
    decidedAt: approval.decidedAt,
    decidedBy: approval.decidedBy,
  };
}

export function buildView(state: AppState, role: Role, runtime: RuntimeInfo): DeskView {
  const full = fullRecord(state.deal);
  const projected = projectRecord(state.deal, role);
  const open = openDiscount(state);
  const quotedPct = open?.requestedPct ?? (state.deal.discountPct > 0 ? state.deal.discountPct : 12);
  const grantedTools = toolsForRole(role);
  return {
    role,
    actor: ACTORS[role],
    runtime,
    policy: {
      repMax: REP_AUTHORITY,
      managerMax: MANAGER_AUTHORITY,
      yourMax: authorityFor(role),
      marginFloor: MARGIN_FLOOR,
    },
    deal: {
      id: state.deal.id,
      account: state.deal.account,
      name: state.deal.name,
      owner: state.deal.owner,
      manager: state.deal.manager,
      buyer: state.deal.buyer,
      buyerEmail: state.deal.buyerEmail,
      stage: state.deal.stage,
      listAmount: state.deal.listAmount,
      discountPct: state.deal.discountPct,
      netAmount: netAmount(state.deal.listAmount, state.deal.discountPct),
      closeDate: String(full.closeDate),
      competitor: state.deal.competitor,
      products: state.deal.products.map((product) => ({
        ...product,
        extended: product.qty * product.unitList,
      })),
      paymentTerms: state.deal.paymentTerms,
      fields: FIELD_CATALOG.map((field) => {
        const visible = field.roles.includes(role);
        const raw = full[field.key];
        const value = !visible
          ? null
          : field.format === "money" && typeof raw === "number"
            ? money(raw)
            : field.format === "percent" && typeof raw === "number"
              ? percent(raw)
              : String(raw);
        return {
          key: field.key,
          label: field.label,
          value,
          redacted: !visible,
          audience: audienceLabel(field.roles),
        };
      }),
    },
    pricing: pricingView(state.deal, role, quotedPct),
    notes: state.notes,
    approvals: state.approvals.map(presentApproval),
    outbox: state.outbox,
    audit: state.audit,
    permissions: {
      tools: TOOL_CATALOG,
      actions: ACTION_CATALOG,
      fields: FIELD_CATALOG.map((field) => ({
        key: field.key,
        label: field.label,
        roles: field.roles,
      })),
      grantedTools,
      grantedActions: actionsForRole(role),
    },
    metrics: computeMetrics(state),
    agentPreview: {
      tools: TOOL_CATALOG.filter((tool) => grantedTools.includes(tool.name)).map((tool) => ({
        name: tool.name,
        description: tool.description,
      })),
      record: projected.record,
      redactedFields: projected.redactedFields,
    },
  };
}
