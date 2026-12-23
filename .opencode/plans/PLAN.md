# Vanta: a Pro-only data agent on Eve, Clerk and Convex

## Context

Vanta has Clerk sign-in and an empty Convex backend, plus an uncommitted Eve scaffold that isn't connected to the app. This plan turns it into a chat agent that:

- does general chat, and can search and read about 750 dummy files stored in Convex
- only answers people who are signed in **and** on the Clerk Billing `pro` plan
- saves each user's chat list in Convex
- costs nothing: OpenRouter free models only, and no paid Vercel, Convex or Clerk usage

Tracked in Velo under CODE-12, "Complete Vanta" (no sub-issues yet).

### What already exists
- The Eve skill and `eve` 1.24.0 are installed, but uncommitted.
- The Clerk dev instance has billing on, with plan `pro` (feature `agent_access`). It also has the `convex` JWT template. Nothing to create, only verify.
- Clerk CLI is logged in and linked. Convex CLI works through `node_modules/.bin/convex`.

### What you need to know first
1. **The Vercel CLI was not found on this Mac.** Only the optional deploy in phase 5 needs it.
2. **OpenRouter's free limit is 20 requests a minute and 50 a day** for the whole account until 10 credits have been bought. Each agent step is a request, so a question that uses file search takes at least two. All users and all testing share the 50.
3. **You add the OpenRouter key yourself** as `OPENROUTER_API_KEY` in `.env.local`, from an account with no credits or card. I won't handle it.
4. **New package installs may fail until about 21:17 IST on 23 Dec.** pnpm blocks packages under 24 hours old, and some locked ones are. I'll wait rather than loosen that rule.
5. **The repo is public**, so every commit gets a secret check first.

## Design

```
Browser ── Clerk token ──> /eve/v1/* ──> Clerk + Pro gate ──> Eve agent ──> OpenRouter :free model
   │                                                             │
   └── Clerk token ──> Convex chats (owner only)                 └── shared secret ──> Convex file routes
```

- **The real gate is the Eve channel.** Page redirects are only for a good experience. Signed out gets 401; signed in without Pro gets 403. The auth function *throws* these; returning `null`, as in Eve's example, would fall through to `localDev()` and let free users in locally.
- **Tokens are fetched before every request.** A downgraded user loses access about a minute later, when the token and stream lease renew.
- **File tools go server to server.** Clerk tokens aren't available inside Eve tools, so tools call Convex HTTP actions with a shared secret, which run internal queries.
- **Convex text search, no embeddings**, because embeddings would add another model dependency.

### Zero-billing rules (apply to every phase)
| Risk | Guard |
|---|---|
| Paid model | Code refuses any model ID, including fallbacks, that doesn't end in `:free`; key has no credits |
| Vercel AI Gateway | Never use string model IDs in Eve; always pass the OpenRouter model object |
| Paid web search and sandbox | `defaultTools: false`; no tool opens a sandbox |
| Vercel trace charges | Turn off Agent Runs export with `disableInstrumentation()` |
| Convex overage | Confirm the team is on **Free** (hard caps), not Starter (bills overage), before seeding |
| Clerk/Stripe | Dev instance and its test payment gateway only |
| Vercel overage | Deploy only if the team is confirmed as Hobby |

## How each phase runs

1. Move the phase's Velo issue to In Progress.
2. Branch from updated `main`. Read the installed Next.js, Eve and Convex docs plus Context7 before writing code.
3. Build, then run the phase's checks.
4. Push and open a PR that lists the check results. **Stop and wait for you.**
5. Merge only after you approve that PR. Then mark its issues Done and start the next phase.

Phase 0 has no PR: it commits straight to `main`.

## Phases and Velo sub-issues

Each phase becomes a sub-issue of CODE-12; each bullet becomes a sub-issue of that phase. I create the whole tree at the start of phase 0.

### Phase 0: Commit the current work
- **Create the Velo issue tree**
- **Check for secrets, then commit and push everything uncommitted:** `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `skills-lock.json`, `.agents/`, `agent/`

### Phase 1: Run Eve on a free model (`phase-1-eve-openrouter`)
- **Connect Eve to Next.js:** wrap the existing config with `withEve` in `next.config.ts`; ignore Eve's local output in `.gitignore`
- **Add the free-only model:** `@openrouter/ai-sdk-provider` in new `agent/lib/model.ts`, with the `:free` guard. Start with `z-ai/glm-5.3:free`, with other tool-capable free models as fallbacks; recheck the live list first
- **Configure the agent:** `agent/agent.ts` gets the model, `modelContextWindowTokens`, `defaultTools: false` and a low `sessionUsage` limit; write real `agent/instructions.md`; add `agent/instrumentation/agent-runs.ts`
- **Set up tests:** add Vitest and test the model guard

*Done when:* a local message streams a reply, OpenRouter shows $0 usage, and a paid model ID fails. The scaffold's channel auth still rejects all non-local callers.

### Phase 2: Sign-in and Pro gate (`phase-2-clerk-pro-gate`)
- **Gate the Eve channel:** rewrite `agent/channels/eve.ts` to use Clerk's `authenticateRequest` with `authorizedParties`, then `has({ plan: "pro" })`. Remove `placeholderAuth()` and `vercelOidc()`; allow `localDev()` only behind an explicit local flag. Disable file uploads. Add `@clerk/backend` 3.40.0, matching the installed version
- **Add the pricing page:** `app/pricing/page.tsx` with `<PricingTable />`, refreshing the token after checkout
- **Protect the chat page:** `app/chat/` sends signed-out users to sign-in and free users to pricing, with a `loading.tsx` because Cache Components is on
- **Test the gate:** signed out, invalid token, free, and Pro

*Done when:* direct requests to `/eve/v1/*` return 401 signed out, 403 on free, and work on Pro after a test checkout.

### Phase 3: Convex files and agent tools (`phase-3-convex-files`)
- **Add the files table:** `convex/schema.ts` with title, category, tags, content and a text-search index
- **Seed about 750 dummy files:** repeatable internal mutation, run in batches; running it twice adds no duplicates. Varied content across several categories, with known facts to test against
- **Add protected file routes:** `convex/http.ts` checks `AGENT_API_SECRET`, then calls internal search, read, list and stats queries with capped result sizes. I generate the secret and set it on both sides without displaying it
- **Add the agent tools:** `search_files`, `read_file` and `list_files` in `agent/tools/`; treat file text as data, not instructions, and cite file titles
- **Test it:** search, limits, and rejection of a missing or wrong secret

*Done when:* the agent answers questions with known answers from the files, and says so when nothing matches.

### Phase 4: Chat screen and saved chats (`phase-4-chat-ui`)
- **Connect Convex to Clerk in the app:** add a `ConvexProviderWithClerk` client provider in `app/layout.tsx`, using the existing `convex/auth.config.ts`
- **Store chats:** a `chats` table (owner, title, Eve session ID, times) and create, list, rename and delete functions that all check the owner. Titles come from the first message, so they use no model request
- **Build the chat:** `useEveAgent` with a fresh Clerk token per request, streaming, a stop button, and visible tool activity
- **Add the sidebar and resume:** `/chat/[sessionId]` reopens a saved conversation. Messages stay in Eve; Convex holds only the list
- **Handle failures and polish:** clear messages for the daily limit, expired sign-in, lost Pro and expired sessions; replace the starter home page and metadata; check mobile and keyboard use

*Done when:* a Pro user can chat, refresh, reopen an old chat, and never see another user's chats.

### Phase 5: Final checks and optional free deploy (`phase-5-verify`)
- **Run the full check** below and fix what it finds
- **Write the README:** setup, environment variable names, seeding, and the zero-billing rules
- **Deploy a preview, only if it's free:** confirm Hobby first, then you install and log in to the Vercel CLI. Set variables, deploy, and repeat the gate checks there. If Hobby can't be confirmed, skip this and keep the app local

A Clerk production launch is out of scope: real payments need Stripe and a production instance.

## Verification

- **Every PR:** `pnpm lint`, type check, tests and `pnpm build` pass; the diff has no secrets.
- **Gate:** call the Eve endpoints directly as signed out, free and Pro. Then cancel Pro mid-session and confirm access ends within about a minute.
- **Isolation:** with two Pro test users, neither can open the other's chat or Eve session, even with the ID.
- **Agent:** one general question, one file search, one question across several files, and one with no matching file.
- **Cost:** OpenRouter usage is $0, there is no AI Gateway or Sandbox usage, and Convex is still on Free.
- **Browser:** sign up, upgrade with Clerk's test payment, chat, refresh, resume and delete, on desktop and mobile widths.

I'll ask before creating Clerk test users. Agent tests stay few and small to fit the 50-a-day limit; automated tests use a mock model.

## Still to confirm during the work
- The Convex and Vercel plan types. I couldn't read either one, and both are checked before anything depends on them.
- Whether the free model providers keep prompts. Until that's checked, use dummy data only.
- How long Eve can reopen an idle session. Its default idle timeout is 30 days; older chats may need to start fresh.