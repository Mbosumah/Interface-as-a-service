export type PriceBookItem = {
  productId: string;
  name: string;
  listPerSeatYear: number;
  costPerSeatYear: number;
};

export type QuoteInput = {
  seats: number;
  termMonths: number;
  discountPct: number;
  floorPct: number;
};

export type Quote = {
  listPerSeatYear: number;
  costPerSeatYear: number;
  seats: number;
  termMonths: number;
  discountPct: number;
  listACV: number;
  acv: number;
  tcv: number;
  marginPct: number;
  floorPct: number;
  floorACV: number;
  floorTCV: number;
};

export function moneyRound(value: number): number {
  return Math.round(value);
}

export function acvFor(listPerSeatYear: number, seats: number, discountPct: number): number {
  return moneyRound(listPerSeatYear * seats * (1 - discountPct / 100));
}

export function tcvFor(acv: number, termMonths: number): number {
  return moneyRound(acv * (termMonths / 12));
}

export function marginFor(listPerSeatYear: number, costPerSeatYear: number, discountPct: number): number {
  const price = listPerSeatYear * (1 - discountPct / 100);
  if (price <= 0) return 0;
  return Math.round(((price - costPerSeatYear) / price) * 1000) / 10;
}

export function quote(book: PriceBookItem, input: QuoteInput): Quote {
  const listACV = acvFor(book.listPerSeatYear, input.seats, 0);
  const acv = acvFor(book.listPerSeatYear, input.seats, input.discountPct);
  const floorACV = acvFor(book.listPerSeatYear, input.seats, input.floorPct);
  return {
    listPerSeatYear: book.listPerSeatYear,
    costPerSeatYear: book.costPerSeatYear,
    seats: input.seats,
    termMonths: input.termMonths,
    discountPct: input.discountPct,
    listACV,
    acv,
    tcv: tcvFor(acv, input.termMonths),
    marginPct: marginFor(book.listPerSeatYear, book.costPerSeatYear, input.discountPct),
    floorPct: input.floorPct,
    floorACV,
    floorTCV: tcvFor(floorACV, input.termMonths),
  };
}
