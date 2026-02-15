# RentasDunia – AI Lead Advisor (Fasa 1)

Conversational landing experience untuk RentasDunia. Fokus:
- Warm up leads (travel vs edutourism)
- Jawab FAQ teras guna konteks statik
- Capture nama/WhatsApp/bajet/timeline secara natural
- Hantar lead ke WhatsApp untuk closing manual

## Project Status
- ✅ Next.js (App Router, TS, Tailwind) scaffolded
- ✅ Conversational state machine (`src/lib/conversationFlow.ts`)
- ✅ Knowledge base skeleton (`src/knowledge/rentasdunia.json`)
- ✅ Architecture notes (`docs/architecture.md`)
- ✅ DeepSeek LLM wrapper + API routes (`src/lib/llmClient.ts`, `src/app/api/*`)
- ✅ Lead logging to `logs/leads.jsonl` + localStorage session restore
- ✅ WhatsApp CTA preview hooked to knowledge base number
- ⏳ Persistent DB + production WhatsApp automation

## Running locally
```bash
cp .env.example .env.local  # fill DEEPSEEK_API_KEY
npm install
npm run dev
```
App available at http://localhost:3000. API routes call DeepSeek using `.env.local` credentials and log leads to `logs/leads.jsonl` (created automatically).

## Files to update next
| Area | File |
| --- | --- |
| Knowledge content | `src/knowledge/rentasdunia.json` |
| Flow logic | `src/lib/conversationFlow.ts` |
| Architecture/task notes | `docs/architecture.md` |

## Deployment Target
- GitHub repo → Vercel project → custom domain (e.g., advisor.rentasdunia.com)

## Next Steps
1. Build UI mockup (chat interface + lead capture components)
2. Add API routes for session state + FAQ/summary LLM calls
3. Hook up lead store (Supabase/Airtable) + WhatsApp CTA logging
