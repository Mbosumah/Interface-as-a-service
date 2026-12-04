import { MARGIN_FLOOR } from "@/lib/policy";

export function netAmount(listAmount: number, discountPct: number): number {
  return Math.round(listAmount * (1 - discountPct / 100));
}

export function marginPercent(net: number, unitCost: number): number {
  if (net <= 0) return 0;
  return Math.round(((net - unitCost) / net) * 1000) / 10;
}

export function marginDollars(net: number, unitCost: number): number {
  return net - unitCost;
}

export function belowFloor(net: number, unitCost: number): boolean {
  return marginPercent(net, unitCost) < MARGIN_FLOOR;
}
