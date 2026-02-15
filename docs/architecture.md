# RentasDunia AI Advisor – Architecture Notes

## Stack
- **Frontend**: Next.js (App Router, TypeScript, Tailwind CSS)
- **Hosting**: Vercel (GitHub integration, custom domain)
- **Conversation UI**: Chat-style component with structured prompts + quick replies
- **Backend logic**: Next.js Route Handlers / Server Actions orchestrating flow state + LLM calls
- **Knowledge Base**: Static JSON (`src/knowledge/rentasdunia.json`) injected into LLM prompts
- **Lead Store**: (TBD) Supabase / Airtable / simple DB adapter for POC

## AI Call Policy
1. **Intro** – first greeting & branch question (LLM call #1)
2. **FAQ handler** – only when lead asks question tagged in KB (LLM call #2 per unique question)
3. **Summary** – compile collected data + CTA (LLM call #3)

Other steps (budget, timeline, contact) handled by deterministic logic per `conversationFlow.ts`.

## State Machine
- Defined in `src/lib/conversationFlow.ts`
- Steps include intro → branch → branch-specific questions → lead capture → summary
- Constants enforce `MAX_AI_MESSAGES = 10`, timeout = 10 minutes
- Each step stores `field` metadata for lead object (name, phone, budget, timeline, etc.)

## API Routes (server actions)
- `POST /api/intro` – fetches first AI greeting via DeepSeek
- `POST /api/faq` – matches question to static FAQ, sends context to DeepSeek, returns answer
- `POST /api/summary` – composes final recommendation summary from collected lead data
- `POST /api/leads` – appends session context + summary into `logs/leads.jsonl` (temporary store)

All routes use `src/lib/llmClient.ts` with DeepSeek API + knowledge prompts.

## Session State
- Frontend caches `{context, messages, step, sessionId}` in `localStorage` (`rentasdunia-session`) for refresh resilience.
- Session ID displayed in UI (first 8 chars) to cross-reference with logs.

## Upcoming Tasks
1. Replace JSONL logging with persistent store (Supabase/Airtable) + WhatsApp CTA logging
2. Implement FAQ cache + classifier tuning (semantic embedding when ready)
3. Analytics panel + CRM/webhook integration
