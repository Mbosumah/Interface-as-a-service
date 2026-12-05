import type { Redacted } from "@/lib/domain";

export type SourceChip = { adapterId: string; displayName: string; simulated: boolean };

export type DeskView = {
  me: { id: string; name: string; role: "rep" | "manager" | "finance"; title: string; discountLimitPct: number };
  users: { id: string; name: string; role: "rep" | "manager" | "finance"; title: string; discountLimitPct: number }[];
  runtime: { mode: "scripted" | "live"; hasKey: boolean; model: string; fallback: string };
  tools: string[];
  suggestedPrompt: string;
  meeting: { account: string; title: string; endedAt: string; date: string };
  otherAccounts: { name: string; stage: string }[];
  revealed: string[];
  deal: {
    id: string;
    name: string;
    stage: string;
    seats: number;
    termMonths: number;
    closeDate: string;
    competitor: string;
    nextStep: string;
    discountPct: number;
    amountACV: number;
    listACV: number;
    tcv: number;
    listPerSeatYear: number;
    account: string;
    owner: string;
    contacts: { name: string; title: string; role: string; email: string }[];
    source: SourceChip;
    costPerSeat: number | Redacted;
    marginPct: number | Redacted;
    floorPct: number | Redacted;
    floorACV: number | Redacted;
    floorTCV: number | Redacted;
    redactedFields: string[];
  } | null;
  notes: {
    summary?: string;
    endedAt?: string;
    date?: string;
    transcriptExcerpt?: string[];
    dates?: { label: string; date: string }[];
    source: SourceChip;
  } | null;
  pricing: {
    rows: {
      discountPct: number;
      acv: number;
      tcv: number;
      approver: string;
      marginPct: number | Redacted;
      floorACV: number | Redacted;
      floorTCV: number | Redacted;
    }[];
    source: SourceChip;
    redactedFields: string[];
  } | null;
  approvalCase: { summary: string; rationale: string; risk: string; recommendation: string; source: SourceChip } | null;
  actions: {
    id: string;
    type: "crm_update" | "discount" | "email";
    status: string;
    payload: Record<string, unknown>;
    before: Record<string, unknown> | null;
    proposerId: string;
    parentActionId: string | null;
    approval: {
      id: string;
      requestedPct: number;
      routedToUserId: string;
      decision: string;
      counterPct: number | null;
      reason: string | null;
    } | null;
  }[];
  outbox: { id: string; to: string; subject: string; body: string; status: "not_sent"; approvedBy: string }[];
  audit: {
    id: string;
    actor: string;
    role: string;
    action: string;
    resource: string;
    before: Record<string, unknown> | null;
    after: Record<string, unknown> | null;
    authority: string;
    onBehalfOf: string | null;
    timestamp: string;
    inputSource?: "voice" | "typed";
  }[];
  timeline: { id: string; tool: string; summary: string; timestamp: string }[];
  metrics: {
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
    inputSource?: "voice" | "typed";
  }[];
  permissionMap: { resource: string; rep: string; manager: string; finance: string }[];
  lastMessage: string;
  pulse: boolean;
  managerName: string;
};
