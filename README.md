# Vanta

Vanta is a private, Pro-only AI data agent built with Next.js, Eve, Clerk, and Convex. Signed-in users on the Clerk Billing `pro` plan can chat with a free OpenRouter model and search or read about 750 dummy records stored in Convex. Chats are saved per owner in Convex.

## Architecture

```
Browser ── Clerk token ──> /eve/v1/* ──> Clerk + Pro gate ──> Eve agent ──> OpenRouter :free model
   │                                                             │
   └── Clerk token ──> Convex chats (owner only)                 └── shared secret ──> Convex file routes
```

- **Eve channel gate:** `agent/channels/eve.ts` authenticates Clerk session tokens and requires the `pro` plan (`agent/lib/clerk-gate.ts`). Signed-out requests get `401`, invalid or non-Pro requests get `401`/`403`; local-dev bypass is only enabled explicitly with `EVE_ALLOW_LOCAL_DEV=true`.
- **File tools:** `agent/tools/{search_files,read_file,list_files}.ts` call protected Convex HTTP actions using `AGENT_API_SECRET`. File content is treated as untrusted data and the agent is instructed to cite file titles.
- **Chats:** `convex/chats.ts` stores chat metadata (not message contents) and checks ownership on every query and mutation. Messages live in Eve; `/chat/[sessionId]` reopens a saved conversation.
- **Zero-cost models:** `agent/lib/model.ts` rejects any model ID that does not end in `:free`, ignores paid fallbacks, and uses the OpenRouter provider object rather than an AI Gateway string model ID.

## Requirements

- Node.js 26.x and pnpm
- A Clerk application on a development instance with Billing enabled and a `pro` plan (feature `agent_access`) plus the Convex JWT template configured
- A Convex deployment (use the **Free** plan so usage is hard-capped)
- An OpenRouter API key from an account with no credits or card

## Environment variables

Create `.env.local` (never commit it) with:

| Variable | Purpose |
| --- | --- |
| `CONVEX_DEPLOYMENT` | Convex deployment selector written by `convex dev` |
| `NEXT_PUBLIC_CONVEX_URL` | Convex client URL |
| `NEXT_PUBLIC_CONVEX_SITE_URL` | Convex HTTP actions base URL |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clerk publishable key |
| `CLERK_SECRET_KEY` | Clerk secret key (server only) |
| `CLERK_FRONTEND_API_URL` | Clerk Frontend API URL for the Convex auth config |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL` | Sign-in route, e.g. `/sign-in` |
| `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | Sign-up route, e.g. `/sign-up` |
| `NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL` | Post-sign-in fallback, e.g. `/chat` |
| `NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL` | Post-sign-up fallback, e.g. `/chat` |
| `OPENROUTER_API_KEY` | OpenRouter API key (server only) |
| `AGENT_API_SECRET` | Shared secret between Eve file tools and Convex HTTP actions |

Optional:

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_APP_URL` | Public app origin used for Clerk `authorizedParties` |
| `CLERK_AUTHORIZED_PARTIES` | Comma-separated extra allowed origins for the Eve gate |
| `EVE_ALLOW_LOCAL_DEV` | Set to `true` only for local development without Clerk credentials |

Set the same `AGENT_API_SECRET` value in the Convex deployment environment:

```bash
pnpm exec convex env set AGENT_API_SECRET <your-secret>
```

Do not print the secret or commit it.

## Install and run locally

```bash
pnpm install
pnpm backend   # Convex dev (keep running)
pnpm frontend  # Next.js dev server, including Eve
```

Open [http://localhost:3000](http://localhost:3000). The app redirects signed-out users from `/chat` to sign-in and signed-in free users to `/pricing`.

## Seed the dummy files

The seed mutation is internal, idempotent, and capped at 100 records per call (default 50). Run all batches from 0 to 750:

```bash
for start in $(seq 0 50 700); do
  pnpm exec convex run files:seedDummyFiles "{\"start\":${start},\"count\":50}"
done
```

Running the same range again reports `inserted: 0` and adds no duplicates. Check the totals with the protected `/files/stats` route or by inspecting the returned summary from each batch.

## Checks

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

Preview the production build locally with `pnpm build && pnpm start`.

## Zero-billing rules

Vanta is designed to cost nothing beyond free tiers:

| Risk | Guard |
| --- | --- |
| Paid model | `agent/lib/model.ts` refuses any model ID, including fallbacks, that does not end in `:free`; the OpenRouter key has no credits or card |
| Vercel AI Gateway | Never use string model IDs in Eve; always pass the OpenRouter model object |
| Paid web search or sandbox | `defaultTools: false`; no tool opens a sandbox |
| Vercel trace charges | Agent Runs export is disabled with `disableInstrumentation()` in `agent/instrumentation/agent-runs.ts` |
| Convex overage | Keep the Convex team on the **Free** plan, which hard-caps usage rather than billing overage |
| Clerk/Stripe | Use a Clerk development instance and its test payment gateway only; a production launch with real payments is out of scope |
| Vercel overage | Deploy only if the team is confirmed as **Hobby**; skip deployment otherwise |

OpenRouter's free tier allows 20 requests per minute and 50 requests per day per account until 10 credits are purchased. Each agent step is a request, and all users and tests share the daily limit.

## Project layout

- `agent/` — Eve agent definition, channel auth gate, free-model factory, file tools, and instructions
- `convex/` — schema, files/seed, protected HTTP routes, and owner-scoped chats
- `app/` — landing page, pricing, protected chat routes, and Clerk sign-in/sign-up pages
- `components/` — chat UI, sidebar, markdown renderer, pricing experience, and shared primitives
- `lib/` — chat error classification, chat title helpers, and shared utilities
