export type Role = "rep" | "manager" | "finance";

export type Authority = "rep_limit_10" | "manager_limit_15" | "finance_limit_25";

export type User = {
  id: string;
  name: string;
  role: Role;
  title: string;
  discountLimitPct: number;
  managerId: string | null;
};

export type Account = { id: string; name: string; industry: string };

export type Contact = {
  id: string;
  accountId: string;
  name: string;
  title: string;
  role: string;
  email: string;
};

export type Opportunity = {
  id: string;
  accountId: string;
  name: string;
  stage: string;
  termMonths: number;
  seats: number;
  closeDate: string;
  ownerId: string;
  competitor: string;
  productId: string;
  floorPct: number;
  nextStep: string;
  discountPct: number;
};

export type CallNote = {
  id: string;
  opportunityId: string;
  date: string;
  endedAt: string;
  summary: string;
  transcriptExcerpt: string[];
  asks: { type: string; pct?: number; condition?: string }[];
  dates: { label: string; date: string }[];
};

export type ActionType = "crm_update" | "discount" | "email";
export type ActionStatus =
  | "pending"
  | "escalated"
  | "approved"
  | "countered"
  | "rejected"
  | "executed";

export type ProposedAction = {
  id: string;
  runId: string | null;
  type: ActionType;
  payload: Record<string, unknown>;
  before: Record<string, unknown>;
  proposerId: string;
  status: ActionStatus;
  requiredRole: Role;
  opportunityId: string;
  parentActionId: string | null;
};

export type ApprovalRequest = {
  id: string;
  actionId: string;
  requestedPct: number;
  routedToUserId: string;
  decision: "pending" | "approved" | "countered" | "rejected";
  counterPct: number | null;
  reason: string | null;
};

export type OutboxEmail = {
  id: string;
  to: string;
  subject: string;
  body: string;
  approvedBy: string;
  queuedAt: string;
  status: "not_sent";
};

export type InputSource = "voice" | "typed";

export type AuditEvent = {
  id: string;
  actor: string;
  actorId: string;
  role: Role;
  action: string;
  resource: string;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  authority: Authority;
  onBehalfOf: string | null;
  timestamp: string;
  inputSource: InputSource;
};

export type RunMetric = {
  runId: string;
  mode: "visual" | "chat";
  userId: string;
  startedAt: string;
  completedAt: string | null;
  edits: number;
  approvals: number;
  escalations: number;
  rejections: number;
  confidence: number | null;
  inputSource: InputSource;
};

export type TimelineEntry = {
  id: string;
  runId: string;
  tool: string;
  summary: string;
  timestamp: string;
};

export type DeskState = {
  seq: number;
  users: User[];
  accounts: Account[];
  contacts: Contact[];
  opportunities: Opportunity[];
  callNotes: CallNote[];
  priceBook: import("@/lib/price").PriceBookItem[];
  actions: ProposedAction[];
  approvals: ApprovalRequest[];
  outbox: OutboxEmail[];
  audit: AuditEvent[];
  metrics: RunMetric[];
  timeline: TimelineEntry[];
  revealed: string[];
  lastMessage: string;
};

export type Redacted = { redacted: true; reason: "Finance only" };

export const FINANCE_ONLY: Redacted = { redacted: true, reason: "Finance only" };

export function isRedacted(value: unknown): value is Redacted {
  return Boolean(
    value &&
      typeof value === "object" &&
      "redacted" in value &&
      (value as { redacted?: boolean }).redacted === true,
  );
}
