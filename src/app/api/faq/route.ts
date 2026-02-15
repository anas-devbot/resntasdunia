import { NextResponse } from "next/server";
import { findBestFAQ } from "@/lib/faq";
import { buildFAQPrompt, buildKnowledgeSummary } from "@/lib/prompts";
import { callLLM } from "@/lib/llmClient";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const question = body?.question?.toString().trim();
  const conversationContext = body?.context ?? {};

  if (!question) {
    return NextResponse.json({ error: "Question is required" }, { status: 400 });
  }

  const match = findBestFAQ(question);
  if (!match) {
    return NextResponse.json({
      answer:
        "Maaf, info tu belum ada dalam database statik kami. Konsultan manusia akan bantu Bos melalui WhatsApp.",
      fallback: true,
    });
  }

  const prompt = buildFAQPrompt(match.entry, question);
  const systemInstructions = `Anda ialah Penasihat RentasDunia. Guna gaya sopan, mesra, yakinkan user tentang fokus keselamatan dan pengalaman bermakna. Hanya guna maklumat dalam context. Jika info tiada, akui dan ajak user teruskan ke WhatsApp.`;

  const messages = [
    { role: "system" as const, content: `${systemInstructions}\n\n${buildKnowledgeSummary()}` },
    { role: "user" as const, content: prompt },
  ];

  try {
    const result = await callLLM(messages, {
      maxTokens: 400,
      temperature: 0.3,
    });

    return NextResponse.json({
      answer: result.text,
      faq: match.entry.question,
      similarity: match.similarity,
      context: conversationContext,
    });
  } catch (error) {
    console.error("FAQ LLM error", error);
    return NextResponse.json(
      {
        answer:
          "Maaf, sistem AI kami sedang sibuk. Izinkan kami follow up melalui WhatsApp sebentar lagi.",
        error: true,
      },
      { status: 500 },
    );
  }
}
