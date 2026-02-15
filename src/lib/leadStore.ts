import fs from "node:fs/promises";
import path from "node:path";
import type { ConversationContext } from "@/lib/conversationFlow";

const LOG_PATH = path.join(process.cwd(), "logs", "leads.jsonl");

export interface LeadPayload {
  context: ConversationContext;
  summary: string;
  source?: string;
}

async function ensureDir() {
  const dir = path.dirname(LOG_PATH);
  await fs.mkdir(dir, { recursive: true });
}

export async function saveLead(payload: LeadPayload) {
  await ensureDir();
  const entry = {
    timestamp: new Date().toISOString(),
    ...payload,
  };
  await fs.appendFile(LOG_PATH, `${JSON.stringify(entry)}\n`, "utf8");
}
