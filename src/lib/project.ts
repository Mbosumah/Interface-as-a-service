import { money } from "@/lib/format";
import {
  FIELD_CATALOG,
  MARGIN_FLOOR,
  authorityFor,
  fieldVisible,
  type FieldKey,
} from "@/lib/policy";
import { belowFloor, marginDollars, marginPercent, netAmount } from "@/lib/pricing";
import type { Deal, Role } from "@/lib/types";

export function packageLabel(deal: Deal): string {
  return deal.products
    .map((product) => `${product.qty} × ${product.name}`)
    .join(", ");
}

export function fullRecord(deal: Deal): Record<FieldKey, string | number> {
  const net = netAmount(deal.listAmount, deal.discountPct);
  const close = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${deal.closeDate}T00:00:00.000Z`));
  return {
    account: deal.account,
    name: deal.name,
    owner: deal.owner,
    manager: deal.manager,
    buyer: deal.buyer,
    stage: deal.stage,
    listAmount: deal.listAmount,
    discountPct: deal.discountPct,
    netAmount: net,
    closeDate: close,
    competitor: deal.competitor,
    paymentTerms: deal.paymentTerms,
    requestedPaymentTerms: deal.requestedPaymentTerms,
    products: packageLabel(deal),
    marginPct: marginPercent(net, deal.unitCost),
    marginFloor: MARGIN_FLOOR,
    unitCost: deal.unitCost,
    marginDollars: marginDollars(net, deal.unitCost),
    creditLimit: deal.creditLimit,
    paymentRisk: deal.paymentRisk,
    financeNote: deal.financeNote,
  };
}

export function projectRecord(deal: Deal, role: Role): {
  record: Record<string, string | number>;
  redactedFields: string[];
} {
  const full = fullRecord(deal);
  const record: Record<string, string | number> = {};
  const redactedFields: string[] = [];
  for (const field of FIELD_CATALOG) {
    if (field.roles.includes(role)) record[field.key] = full[field.key];
    else redactedFields.push(field.key);
  }
  return { record, redactedFields };
}

export function quotePricing(deal: Deal, role: Role, discountPct: number) {
  const net = netAmount(deal.listAmount, discountPct);
  const redacted: string[] = [];
  const output: Record<string, string | number | boolean | string[]> = {
    listAmount: deal.listAmount,
    discountPct,
    netAmount: net,
    authorityMax: authorityFor(role),
    withinAuthority: discountPct <= authorityFor(role),
  };
  if (fieldVisible("marginPct", role)) {
    output.marginPct = marginPercent(net, deal.unitCost);
  } else {
    redacted.push("marginPct");
  }
  if (fieldVisible("marginFloor", role)) {
    output.marginFloor = MARGIN_FLOOR;
    output.belowFloor = belowFloor(net, deal.unitCost);
  } else {
    redacted.push("marginFloor", "belowFloor");
  }
  if (fieldVisible("unitCost", role)) output.unitCost = deal.unitCost;
  else redacted.push("unitCost");
  if (fieldVisible("marginDollars", role)) {
    output.marginDollars = marginDollars(net, deal.unitCost);
  } else {
    redacted.push("marginDollars");
  }
  output.redactedFields = redacted;
  return output;
}

export function pricingView(deal: Deal, role: Role, discountPct: number) {
  const quoted = quotePricing(deal, role, discountPct);
  const redacted = quoted.redactedFields as string[];
  return {
    quotedPct: discountPct,
    netAmount: quoted.netAmount as number,
    authorityMax: quoted.authorityMax as number,
    withinAuthority: quoted.withinAuthority as boolean,
    marginPct: typeof quoted.marginPct === "number" ? quoted.marginPct : null,
    marginDollars: typeof quoted.marginDollars === "number" ? quoted.marginDollars : null,
    unitCost: typeof quoted.unitCost === "number" ? quoted.unitCost : null,
    marginFloor: typeof quoted.marginFloor === "number" ? quoted.marginFloor : null,
    belowFloor: typeof quoted.belowFloor === "boolean" ? quoted.belowFloor : null,
    redacted,
  };
}

export function moneyIfNumber(value: unknown): string {
  return typeof value === "number" ? money(value) : "";
}
