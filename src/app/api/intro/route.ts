import { NextResponse } from "next/server";
import { callLLM } from "@/lib/llmClient";
import { buildKnowledgeSummary } from "@/lib/prompts";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const leadName = body?.name?.toString() ?? "tetamu";

  const systemPrompt = `Anda ialah Penasihat RentasDunia. Sambut lead secara mesra, jelaskan fokus travel & edutourism, dan tanya sama ada mereka berminat untuk travel experiential atau edutourism.`;

  const userPrompt = `Lead name: ${leadName}. Tulis intro pendek (2-3 ayat) + ajak pilih travel atau edutourism.`;

  try {
    const result = await callLLM(
      [
        { role: "system" as const, content: `${systemPrompt}\n\n${buildKnowledgeSummary()}` },
        { role: "user" as const, content: userPrompt },
      ],
      { temperature: 0.45, maxTokens: 250 },
    );

    return NextResponse.json({ intro: result.text });
  } catch (error) {
    console.error("Intro LLM error", error);
    return NextResponse.json(
      {
        intro:
          "Terima kasih berminat dengan RentasDunia! Boleh beritahu sama ada Bos fokus kepada travel experiential atau edutourism pelajar?",
        error: true,
      },
      { status: 500 },
    );
  }
}
