import { NextResponse } from "next/server";
import { saveLead } from "@/lib/leadStore";
import type { ConversationContext } from "@/lib/conversationFlow";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const context = body?.context as ConversationContext | undefined;
  const summary = body?.summary?.toString();
  const source = body?.source?.toString();

  if (!context || !summary) {
    return NextResponse.json({ error: "context and summary required" }, { status: 400 });
  }

  try {
    await saveLead({ context, summary, source });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Save lead error", error);
    return NextResponse.json({ ok: false, error: "Failed to save" }, { status: 500 });
  }
}
