import type { AppState } from "@/lib/types";

export function createSeed(): AppState {
  return {
    seq: 0,
    deal: {
      id: "acme-fleet",
      account: "Acme Logistics",
      name: "Regional Fleet Expansion",
      owner: "Jordan Lee",
      manager: "Priya Shah",
      buyer: "Dana Okonkwo",
      buyerEmail: "dana.okonkwo@acmelogistics.example",
      stage: "Negotiation",
      listAmount: 480_000,
      discountPct: 0,
      closeDate: "2026-03-28",
      competitor: "Fleetio",
      products: [
        {
          sku: "ROUTE-SEAT",
          name: "Route optimization seats",
          qty: 40,
          unitList: 8_000,
        },
        { sku: "TELE-HW", name: "Telematics kits", qty: 40, unitList: 4_000 },
      ],
      paymentTerms: "Net 30",
      requestedPaymentTerms: "Net 45",
      unitCost: 210_000,
      creditLimit: 500_000,
      paymentRisk: "Low",
      financeNote:
        "Credit file clean through 2025. Cost basis is not for sales distribution.",
    },
    notes: [
      {
        id: "note-1",
        at: "2026-12-02T15:10:00.000Z",
        author: "Jordan Lee",
        title: "Procurement prep with Dana Okonkwo",
        body: "Dana, VP Operations, said Fleetio came in twelve percent under our list. She can take 12% to Friday's board without another pricing meeting. Below that, procurement reopens the bake-off. Legal is not the blocker. Net 45 was a nice-to-have. Net 30 is fine.",
      },
      {
        id: "note-2",
        at: "2026-11-20T18:40:00.000Z",
        author: "Jordan Lee",
        title: "Discovery, fleet ops",
        body: "Acme runs 40 regional trucks out of Columbus and Allentown. They want route optimization live before the spring bid season. Hardware has to ship with the seats. The competitor is Fleetio. There is no second discounting round if we miss Friday.",
      },
    ],
    approvals: [],
    outbox: [],
    audit: [],
  };
}
