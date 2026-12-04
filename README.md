# Interface as a Service

A neutral visual layer over a deal desk. The Acme Logistics opportunity sits in a demo CRM. A headless pricing API, call notes, and an outbox sit beside it. Chat and the visual desk share one backend. The agent only receives the tools and fields for the role you are wearing, and nothing is written until a person approves it.

This is a pitch demo. The systems behind the layer are mocks. The permission checks and the approval state machine are real.

## Demo script

You start as Jordan Lee, account executive.

1. Request 12% on Acme Logistics. The rep authority is 10%, so the request is blocked and escalated to Priya Shah. The CRM discount stays at 0% and the outbox stays empty.
2. Switch to Priya Shah, sales manager. Margin is visible. Unit cost and the finance note are not.
3. Approve 12%, counter (try 10%), or reject. That decision does not write the CRM.
4. Approve the CRM update. Only then does the opportunity change.
5. Approve the follow-up draft. It lands in the outbox as an approved message that has not been sent.
6. Switch to Chris Adeyemi, finance partner. Cost, margin dollars, credit limit, payment risk, and the finance note are visible. Finance cannot request or decide.
7. Open Chat and ask the layer to approve the discount and update the CRM. It refuses. Those actions are not tools.
8. Open Metrics. The counts are computed from the same audit log.

The strip under the header tracks these steps.

## Run the scripted demo

No API key is required. Scripted mode is the default when `OPENROUTER_API_KEY` is empty, and it is also what `DEMO_MODE=scripted` forces.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The badge in the header should say **Scripted demo**.

Scripted replies still call the real tool gate. A 12% request from the rep is blocked by the same function the visual button uses.

## Run with a model

```bash
cp .env.example .env.local
```

Set `OPENROUTER_API_KEY` and `DEMO_MODE=live`. The visual buttons keep working without the model. Chat uses the Vercel AI SDK through OpenRouter, with the fallback model if the first call throws.

On each live turn the server fetches `https://openrouter.ai/api/v1/models`. If `OPENROUTER_MODEL` or `OPENROUTER_FALLBACK_MODEL` is not in that list, it swaps to a current id and returns the swap on the chat response. The defaults below were present in the catalog on 4 Dec 2026:

- `anthropic/claude-sonnet-4.6`
- `anthropic/claude-haiku-4.5`

`google/gemini-2.5-flash` was not in that catalog, so it is not a default.

## Environment

| Variable | Purpose |
| --- | --- |
| `OPENROUTER_API_KEY` | OpenRouter key. Empty means scripted mode unless `DEMO_MODE=live`. |
| `OPENROUTER_MODEL` | Primary model id. |
| `OPENROUTER_FALLBACK_MODEL` | Used when the primary call throws. |
| `DEMO_MODE` | `scripted` or `live`. Omit it to follow the key: no key means scripted. |
| `STATE_SECRET` | Key for the encrypted desk token. Set a real value on any shared deploy. |

Do not commit `.env`, `.env.local`, or a key. `.env.example` is the only env file in git.

## What is mocked

- The CRM, call notes, pricing service, and outbox are in-process fixtures for one opportunity, Acme Logistics / Regional Fleet Expansion.
- The role switcher is the session. There is no SSO. The server still enforces the role you send: a rep payload cannot include finance fields.
- Desk state is an encrypted token held in the browser, so the demo runs on Vercel without a database. Resetting the demo starts from the fixture again.
- Follow-ups are never sent.
- The scripted agent is a deterministic narrator. It is not a model.

## Permission model

| | Rep (Jordan Lee) | Manager (Priya Shah) | Finance (Chris Adeyemi) |
| --- | --- | --- | --- |
| Discount authority | 10% | 18% | none |
| Request a discount | yes | no | no |
| Decide an escalation | no | yes | no |
| Release a CRM write or follow-up | no | yes | no |
| Margin percent and floor | withheld | visible | visible |
| Unit cost, margin dollars, credit, payment risk, finance note | withheld | withheld | visible |

The agent tool list is built from that role. `decide_discount` and `decide_write` are human actions. They are not tools for any role. Field redaction drops keys from the JSON. It does not send a masked placeholder value. Every denial, redaction, block, escalation, and write is audited, and the audit text does not contain withheld values.

An in-policy request (8%, for example) still waits for the rep to confirm, and the CRM write still waits for the manager. Nothing auto-approves.

## Tests

```bash
npm test
npm run build
```

`npm test` covers the permission gate (tool lists, field redaction, denied calls, scripted refusal) and the approval state machine (block, escalate, approve, counter, reject, separate write gates, no send).

## Deploy

The app is a standard Next.js App Router project. Import it on Vercel, set the env vars above, and leave `DEMO_MODE=scripted` if you want the guaranteed path. `STATE_SECRET` should be a long random string so desk tokens cannot be forged.
