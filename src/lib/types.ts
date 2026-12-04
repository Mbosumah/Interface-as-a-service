export type Role = "rep" | "manager" | "finance";

export type DealStage =
  | "Discovery"
  | "Proposal"
  | "Negotiation"
  | "Verbal commit"
  | "Closed lost";

export type Deal = {
  id: string;
  account: string;
  name: string;
  owner: string;
  manager: string;
  buyer: string;
  buyerEmail: string;
  stage: DealStage;
  listAmount: number;
  discountPct: number;
  closeDate: string;
  competitor: string;
  products: {
    sku: string;
    name: string;
    qty: number;
    unitList: number;
  }[];
  paymentTerms: string;
  requestedPaymentTerms: string;
  unitCost: number;
  creditLimit: number;
  paymentRisk: string;
  financeNote: string;
};

export type CallNote = {
  id: string;
  at: string;
  author: string;
  title: string;
  body: string;
};

export type DiscountStatus =
  | "pending_confirmation"
  | "escalated"
  | "approved"
  | "countered"
  | "rejected";

export type WriteStatus = "pending_approval" | "applied" | "rejected";

export type CrmPatch = {
  discountPct: number;
  netAmount: number;
  stage: DealStage;
  previousDiscountPct: number;
  previousStage: DealStage;
};

export type EmailDraft = {
  to: string;
  subject: string;
  body: string;
};

export type DiscountApproval = {
  id: string;
  kind: "discount";
  status: DiscountStatus;
  requestedPct: number;
  decidedPct: number | null;
  requestedBy: Role;
  assignedTo: Role;
  blocked: boolean;
  blockReason: string | null;
  reason: string | null;
  decidedBy: Role | null;
  createdAt: string;
  decidedAt: string | null;
};

export type CrmApproval = {
  id: string;
  kind: "crm_update";
  status: WriteStatus;
  parentId: string;
  patch: CrmPatch;
  summary: string;
  createdAt: string;
  decidedBy: Role | null;
  decidedAt: string | null;
};

export type FollowupApproval = {
  id: string;
  kind: "followup";
  status: WriteStatus;
  parentId: string;
  draft: EmailDraft;
  createdAt: string;
  decidedBy: Role | null;
  decidedAt: string | null;
};

export type Approval = DiscountApproval | CrmApproval | FollowupApproval;

export type OutboxItem = {
  id: string;
  approvalId: string;
  to: string;
  subject: string;
  body: string;
  status: "approved_unsent";
  createdAt: string;
};

export type AuditOutcome =
  | "allowed"
  | "denied"
  | "redacted"
  | "blocked"
  | "escalated"
  | "approved"
  | "countered"
  | "rejected"
  | "applied"
  | "refused";

export type AuditEvent = {
  id: string;
  at: string;
  role: Role;
  actor: string;
  action: string;
  tool?: string;
  outcome: AuditOutcome;
  detail: string;
  fields?: string[];
};

export type AppState = {
  seq: number;
  deal: Deal;
  notes: CallNote[];
  approvals: Approval[];
  outbox: OutboxItem[];
  audit: AuditEvent[];
};

export type FieldView = {
  key: string;
  label: string;
  value: string | null;
  redacted: boolean;
  audience: string;
};

export type ApprovalView = {
  id: string;
  kind: Approval["kind"];
  status: string;
  requestedPct?: number;
  decidedPct?: number | null;
  blocked?: boolean;
  blockReason?: string | null;
  assignedTo?: Role;
  reason?: string | null;
  summary?: string;
  patch?: CrmPatch;
  draft?: EmailDraft;
  createdAt: string;
  decidedAt?: string | null;
  decidedBy?: Role | null;
};

export type ToolTrace = {
  tool: string;
  ok: boolean;
  summary: string;
};

export type RuntimeInfo = {
  mode: "scripted" | "live";
  hasKey: boolean;
  model: string;
  fallback: string;
};

export type Metrics = {
  toolCalls: number;
  denials: number;
  redactions: number;
  blocks: number;
  escalations: number;
  decisions: number;
  rejections: number;
  writesApplied: number;
  byRole: { role: Role; label: string; count: number }[];
  byTool: { tool: string; count: number }[];
  recent: AuditEvent[];
  funnel: { label: string; value: number; detail: string }[];
};

export type DeskView = {
  role: Role;
  actor: { name: string; title: string; initials: string };
  runtime: RuntimeInfo;
  policy: { repMax: number; managerMax: number; yourMax: number; marginFloor: number };
  deal: {
    id: string;
    account: string;
    name: string;
    owner: string;
    manager: string;
    buyer: string;
    buyerEmail: string;
    stage: string;
    listAmount: number;
    discountPct: number;
    netAmount: number;
    closeDate: string;
    competitor: string;
    products: {
      sku: string;
      name: string;
      qty: number;
      unitList: number;
      extended: number;
    }[];
    paymentTerms: string;
    fields: FieldView[];
  };
  pricing: {
    quotedPct: number;
    netAmount: number;
    authorityMax: number;
    withinAuthority: boolean;
    marginPct: number | null;
    marginDollars: number | null;
    unitCost: number | null;
    marginFloor: number | null;
    belowFloor: boolean | null;
    redacted: string[];
  };
  notes: CallNote[];
  approvals: ApprovalView[];
  outbox: OutboxItem[];
  audit: AuditEvent[];
  permissions: {
    tools: { name: string; description: string; roles: Role[] }[];
    actions: { name: string; description: string; roles: Role[] }[];
    fields: { key: string; label: string; roles: Role[] }[];
    grantedTools: string[];
    grantedActions: string[];
  };
  metrics: Metrics;
  agentPreview: {
    tools: { name: string; description: string }[];
    record: Record<string, string | number>;
    redactedFields: string[];
  };
};

export type HumanAction =
  | { type: "request_discount"; percent: number }
  | { type: "confirm_discount"; approvalId: string }
  | {
      type: "decide_discount";
      approvalId: string;
      decision: "approve" | "counter" | "reject";
      counterPct?: number;
      reason?: string;
    }
  | {
      type: "decide_write";
      approvalId: string;
      decision: "approve" | "reject";
    };

export type ActionResult = {
  ok: boolean;
  status: number;
  message: string;
  state: AppState;
  output?: unknown;
};
