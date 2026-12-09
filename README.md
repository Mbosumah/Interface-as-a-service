# Interface as a Service

The interface for headless software. Ask once, agents work your tools, and you stay in charge.

The home screen is a request bar. A run shows a slim progress line and one card: the route choice, a gate, or the result. The work view (Map, Handoffs, Timeline) stays collapsed until you open it. Team plays, the agent library, Setup, Insights, and Skins (coming soon) are in the nav. The signed-in menu switches the demo persona.

The Northwind discount is a real desk run, not a static screen. Sam sends 12% / 2-yr or 15% as asked. That creates an escalated approval in the encrypted demo state. Switching to Dana Cole and approving writes the decision through the same approve endpoint. Sam’s card then reads approved. Scripted mode is the default. A live model is used only when `DEMO_MODE=live` and `OPENROUTER_API_KEY` are set.

This is a demo. Names, prices, and times on screen are sample data. Permission checks, price-book math, escalation, and the audit log still run on the server.

## Numbers

Acme Logistics, Fleet Analytics 2-year renewal. 200 seats at $600 per seat per year.

| Discount | ACV | TCV | Who can approve |
| --- | --- | --- | --- |
| List | $120,000 | $240,000 | — |
| 10% | $108,000 | $216,000 | Sam Rivera, rep |
| 12% (asked) | $105,600 | $211,200 | Dana Cole, manager (limit 15%) |
| 15% floor | $102,000 | $204,000 | Dana; above 15% goes to Lee Park, finance (limit 25%) |

Cost to serve is $330 per seat per year. Margin at 12% is 37.5%. At 10% it is 38.9%. Margin, cost, and the floor price are finance-only. Every figure is computed from `data/seed/price-book.json`.

People: Sam Rivera (rep), Dana Cole (manager), Lee Park (finance). Customer contacts: Tom Becker (CFO) and Priya Shah (VP Ops). Competitor: RouteIQ.

## Three-minute demo

| Time | Do | Say |
| --- | --- | --- |
| 0:00–0:20 | Home as Sam. Point at the role switcher, the permission map, and the Demo labels. | Every company now has agents inside every tool. Nobody has one place to see and approve what they're doing across them. |
| 0:20–0:50 | Hold the mic and say: "Handle Acme's discount request from today's call." Or press the suggested prompt. Cards land from Demo CRM, Demo Notes, and the headless pricing service. The run badge reads Voice or Typed. | One request, three systems. Every card shows where it came from. The pricing service has no UI of its own, so this is its interface. |
| 0:50–1:05 | Point at the lock chips on margin and the floor. | Sam's a rep, so margin and the floor price never leave the server for him. |
| 1:05–1:35 | The agent proposes 12%. It is blocked, then becomes a request to Dana. | Twelve percent is over Sam's authority. Instead of failing, the request turns into an approval routed to his manager. Policy lives in the product, not in a Slack thread. |
| 1:35–2:05 | Switch to Dana. Review the case and counter at 11%, or approve 12%. | Same workspace, manager permissions. The call and the numbers are right here. She decides in one click. |
| 2:05–2:20 | Switch to Lee. | Finance sees the margin and the full audit trail: who approved what, and under whose authority. |
| 2:20–2:45 | Back to Sam. Edit and approve the CRM diff, then the follow-up. Open the record drawer. | Nothing writes until a human approves. The CRM is updated, and the email is queued in the demo outbox. |
| 2:45–3:00 | Toggle to Chat and show the same flow as text. | Same model, same tools, same permissions. The only difference is the interface. |

## Run the scripted demo

No API key. `DEMO_MODE=auto` (the default) is scripted when `OPENROUTER_API_KEY` is empty. `DEMO_MODE=scripted` forces it.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000. The badge reads **Scripted demo**. Reset demo starts from the seed. `DEMO_FAST=1` skips the 400–1000ms pause between steps.

## Run with a model

Set `OPENROUTER_API_KEY` and `DEMO_MODE=live` in `.env.local`. Chat and the workspace call `/api/agent`. The live path uses the Vercel AI SDK `streamText` through OpenRouter, capped at 10 steps, with the fallback model if the primary call throws.

Defaults, confirmed on the OpenRouter catalog on 4 Dec 2026:

- `anthropic/claude-sonnet-4.5`
- `openai/gpt-4.1-mini`

If either id is missing from the live catalog, the server swaps it for a current equivalent.

## Environment

| Variable | Default | Notes |
| --- | --- | --- |
| `OPENROUTER_API_KEY` | empty | Secret. `.env.local` or the host only. |
| `OPENROUTER_MODEL` | `anthropic/claude-sonnet-4.5` | Used when the env value is empty. |
| `OPENROUTER_FALLBACK_MODEL` | `openai/gpt-4.1-mini` | After a primary error. |
| `DEMO_MODE` | `auto` | `auto`, `scripted`, or `live`. |
| `DEMO_FAST` | `0` | `1` removes step delays. Tests set this. |
| `STATE_SECRET` | a demo default | Encrypts the desk token. Set a real value before any shared deploy. |

`.env.example` has no values. Do not commit a key.

## What is mocked

Demo CRM, Demo Notes, the pricing service, and Demo outbox are fixtures in `data/seed`. `POST /api/demo/reset` reloads them. There is no database and no email send. The role switcher is the session (`x-demo-user`). The desk state is an encrypted token so the demo runs on Vercel without shared memory. Salesforce and monday.com are not connected. The adapter interface in `src/lib/adapters.ts` is what those would implement.

## Permissions

| Tool / resource | Rep (Sam, 10%) | Manager (Dana, 15%) | Finance (Lee, 25%) |
| --- | --- | --- | --- |
| Demo CRM: opportunity, contacts | Read, Propose | Read, Propose, Write | Read |
| Demo CRM: margin, cost, floor | Hidden | Hidden | Read |
| Call notes | Read | Read | Read |
| Pricing quotes | Read, Propose ≤10% | Read, Write ≤15% | Read, Write ≤25%, sees floor |
| Discount approval | Request only | Approve / Counter / Reject ≤15% | Approve / Counter / Reject >15% |
| Demo outbox | Propose, Write own drafts | Read | — |
| Audit log | Read own | Read team | Read all |

A 12% request returns `escalated` and an approval routed to Dana. It does not throw, and it does not write. Above 15% routes to Lee. Reject requires a reason. The model has no execute tool. Audit rows record actor, role, action, before, after, and `authority` of `rep_limit_10`, `manager_limit_15`, or `finance_limit_25`.

## Tests

```bash
npm test
```

That runs the unit tests and Playwright (`DEMO_FAST=1`). The browser test runs the hero script five times. Unit tests cover the price book, redaction, escalation, the 403 for a rep approval, finance routing, counter, reject-without-reason, and the explicit CRM and outbox writes.

## Deploy

Import the Next.js app on Vercel. Leave the key empty for the scripted demo, or set `OPENROUTER_API_KEY` and `DEMO_MODE=live`. Set `STATE_SECRET` to a long random string.
