import { readFileSync } from "fs";
import path from "path";

import type {
  Account,
  CallNote,
  Contact,
  DeskState,
  Opportunity,
  User,
} from "@/lib/domain";
import type { PriceBookItem } from "@/lib/price";

function readJson<T>(name: string): T {
  const file = path.join(process.cwd(), "data", "seed", name);
  return JSON.parse(readFileSync(file, "utf8")) as T;
}

export function loadSeed(): DeskState {
  return {
    seq: 0,
    users: readJson<User[]>("users.json"),
    accounts: readJson<Account[]>("accounts.json"),
    contacts: readJson<Contact[]>("contacts.json"),
    opportunities: readJson<Opportunity[]>("opportunities.json"),
    callNotes: readJson<CallNote[]>("call-notes.json"),
    priceBook: readJson<PriceBookItem[]>("price-book.json"),
    actions: [],
    approvals: [],
    outbox: [],
    audit: [],
    metrics: [],
    timeline: [],
    revealed: [],
    lastMessage: "",
  };
}

export function userById(state: DeskState, id: string): User | undefined {
  return state.users.find((user) => user.id === id);
}

export function userByRole(state: DeskState, role: User["role"]): User {
  const user = state.users.find((item) => item.role === role);
  if (!user) throw new Error(`Missing seeded ${role}.`);
  return user;
}

export function bookFor(state: DeskState, productId: string): PriceBookItem {
  const book = state.priceBook.find((item) => item.productId === productId);
  if (!book) throw new Error(`Missing price book item ${productId}.`);
  return book;
}

export function heroOpportunity(state: DeskState): Opportunity {
  const opportunity = state.opportunities.find((item) => item.id === "opp-acme");
  if (!opportunity) throw new Error("Missing Acme opportunity.");
  return opportunity;
}

export function nextId(state: DeskState, prefix: string): { state: DeskState; id: string } {
  const seq = state.seq + 1;
  return { state: { ...state, seq }, id: `${prefix}-${seq}` };
}
