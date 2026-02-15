import { NextResponse } from "next/server";
import { callLLM } from "@/lib/llmClient";
import { buildKnowledgeSummary, buildSummaryPrompt } from "@/lib/prompts";
import type { ConversationContext } from "@/lib/conversationFlow";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const context = body?.context as ConversationContext | undefined;

  if (!context) {
    return NextResponse.json({ error: "Conversation context required" }, { status: 400 });
  }

  const systemPrompt = `Anda ialah Penasihat RentasDunia. Tugas anda merumuskan cadangan berdasarkan maklumat lead. Nada mesra, yakin, tekankan nilai keselamatan dan pengalaman bermakna. Akhiri dengan ajakan WhatsApp.`;
  const summaryPrompt = buildSummaryPrompt(context);

  const messages = [
    { role: "system" as const, content: `${systemPrompt}\n\n${buildKnowledgeSummary()}` },
    { role: "user" as const, content: summaryPrompt },
  ];

  try {
    const result = await callLLM(messages, { temperature: 0.4, maxTokens: 500 });
    return NextResponse.json({ summary: result.text });
  } catch (error) {
    console.error("Summary LLM error", error);
    return NextResponse.json(
      {
        summary:
          "Ringkasan automatik tak berjaya. Konsultan kami akan hubungi Bos melalui WhatsApp secepat mungkin.",
        error: true,
      },
      { status: 500 },
    );
  }
}
