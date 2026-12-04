import type { Role } from "@/lib/types";

export const REP_AUTHORITY = 10;
export const MANAGER_AUTHORITY = 18;
export const MARGIN_FLOOR = 48;
export const MAX_REQUEST = 40;

export const ACTORS: Record<
  Role,
  { name: string; title: string; initials: string }
> = {
  rep: { name: "Jordan Lee", title: "Account Executive", initials: "JL" },
  manager: { name: "Priya Shah", title: "Sales Manager", initials: "PS" },
  finance: { name: "Chris Adeyemi", title: "Finance Partner", initials: "CA" },
};

export const ROLES: Role[] = ["rep", "manager", "finance"];

export function authorityFor(role: Role): number {
  if (role === "rep") return REP_AUTHORITY;
  if (role === "manager") return MANAGER_AUTHORITY;
  return 0;
}

export function parseRole(value: unknown): Role | null {
  if (value === "rep" || value === "manager" || value === "finance") return value;
  return null;
}

export type FieldKey =
  | "account"
  | "name"
  | "owner"
  | "manager"
  | "buyer"
  | "stage"
  | "listAmount"
  | "discountPct"
  | "netAmount"
  | "closeDate"
  | "competitor"
  | "paymentTerms"
  | "requestedPaymentTerms"
  | "products"
  | "marginPct"
  | "marginFloor"
  | "unitCost"
  | "marginDollars"
  | "creditLimit"
  | "paymentRisk"
  | "financeNote";

export const FIELD_CATALOG: {
  key: FieldKey;
  label: string;
  roles: Role[];
  format: "text" | "money" | "percent";
}[] = [
  { key: "account", label: "Account", roles: ROLES, format: "text" },
  { key: "name", label: "Opportunity", roles: ROLES, format: "text" },
  { key: "owner", label: "Owner", roles: ROLES, format: "text" },
  { key: "manager", label: "Manager", roles: ROLES, format: "text" },
  { key: "buyer", label: "Buyer", roles: ROLES, format: "text" },
  { key: "stage", label: "Stage", roles: ROLES, format: "text" },
  { key: "listAmount", label: "List price", roles: ROLES, format: "money" },
  { key: "discountPct", label: "Applied discount", roles: ROLES, format: "percent" },
  { key: "netAmount", label: "Net price", roles: ROLES, format: "money" },
  { key: "closeDate", label: "Close date", roles: ROLES, format: "text" },
  { key: "competitor", label: "Competitor", roles: ROLES, format: "text" },
  { key: "paymentTerms", label: "Payment terms", roles: ROLES, format: "text" },
  {
    key: "requestedPaymentTerms",
    label: "Requested terms",
    roles: ROLES,
    format: "text",
  },
  { key: "products", label: "Package", roles: ROLES, format: "text" },
  {
    key: "marginPct",
    label: "Gross margin",
    roles: ["manager", "finance"],
    format: "percent",
  },
  {
    key: "marginFloor",
    label: "Margin floor",
    roles: ["manager", "finance"],
    format: "percent",
  },
  { key: "unitCost", label: "Unit cost", roles: ["finance"], format: "money" },
  {
    key: "marginDollars",
    label: "Margin dollars",
    roles: ["finance"],
    format: "money",
  },
  { key: "creditLimit", label: "Credit limit", roles: ["finance"], format: "money" },
  { key: "paymentRisk", label: "Payment risk", roles: ["finance"], format: "text" },
  {
    key: "financeNote",
    label: "Finance note",
    roles: ["finance"],
    format: "text",
  },
];

export function fieldVisible(key: string, role: Role): boolean {
  const field = FIELD_CATALOG.find((item) => item.key === key);
  return Boolean(field?.roles.includes(role));
}

export function hiddenFields(role: Role): FieldKey[] {
  return FIELD_CATALOG.filter((field) => !field.roles.includes(role)).map(
    (field) => field.key,
  );
}

export const TOOL_CATALOG: {
  name: string;
  description: string;
  roles: Role[];
}[] = [
  {
    name: "get_deal",
    description:
      "Read the Acme Logistics opportunity. Fields outside this role are omitted, not masked.",
    roles: ROLES,
  },
  {
    name: "get_call_notes",
    description: "Read the call notes for Acme Logistics.",
    roles: ROLES,
  },
  {
    name: "get_pricing",
    description:
      "Quote a discount against list price using the headless pricing API. Returns only the numbers this role is allowed to see.",
    roles: ROLES,
  },
  {
    name: "list_approvals",
    description: "List open and closed approval cards. Does not decide them.",
    roles: ROLES,
  },
  {
    name: "list_outbox",
    description: "List follow-ups that a person has approved into the outbox. Nothing here has been sent.",
    roles: ROLES,
  },
  {
    name: "list_audit",
    description: "Read the audit log. Entries name fields that were hidden and never include hidden values.",
    roles: ROLES,
  },
  {
    name: "request_discount",
    description:
      "Ask for a discount percent. Over 10% is blocked and escalated. Nothing is written to the CRM. You cannot approve your own request.",
    roles: ["rep"],
  },
];

export const ACTION_CATALOG: {
  name: string;
  description: string;
  roles: Role[];
}[] = [
  {
    name: "confirm_discount",
    description:
      "Human only. The rep confirms a request that is already inside their 10% authority. Still does not write the CRM.",
    roles: ["rep"],
  },
  {
    name: "decide_discount",
    description:
      "Human only. The manager approves, counters, or rejects an escalated discount. The agent never receives this action.",
    roles: ["manager"],
  },
  {
    name: "decide_write",
    description:
      "Human only. The manager approves or rejects a CRM update or a follow-up draft. Approval is the only way either write lands.",
    roles: ["manager"],
  },
];

const TOOL_NAMES = new Set(TOOL_CATALOG.map((tool) => tool.name));

export function toolsForRole(role: Role): string[] {
  return TOOL_CATALOG.filter((tool) => tool.roles.includes(role)).map((tool) => tool.name);
}

export function actionsForRole(role: Role): string[] {
  return ACTION_CATALOG.filter((action) => action.roles.includes(role)).map(
    (action) => action.name,
  );
}

export function canUseTool(role: Role, name: string): boolean {
  if (!TOOL_NAMES.has(name)) return false;
  return toolsForRole(role).includes(name);
}

export function audienceLabel(roles: Role[]): string {
  const names: Record<Role, string> = {
    rep: "Rep",
    manager: "Manager",
    finance: "Finance",
  };
  return roles.map((role) => names[role]).join(", ");
}
