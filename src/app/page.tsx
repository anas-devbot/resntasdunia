"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Branch, ConversationContext, ConversationStepId } from "@/lib/conversationFlow";
import {
  conversationSteps,
  getNextStep,
  INACTIVITY_TIMEOUT_MS,
  MAX_AI_MESSAGES,
} from "@/lib/conversationFlow";
import { knowledgeBase } from "@/lib/knowledge";

interface Message {
  id: string;
  stepId?: ConversationStepId;
  role: "ai" | "user" | "system";
  text: string;
  meta?: string;
}

const introStepDefinition = conversationSteps.find((s) => s.id === "intro");
const branchStepDefinition = conversationSteps.find((s) => s.id === "branchSelection");

const baseContext: ConversationContext = {
  messagesFromAI: introStepDefinition?.requiresAI ? 1 : 0,
  lead: {},
};

const STORAGE_KEY = "rentasdunia-session";

function buildSummary(ctx: ConversationContext): string {
  const branchCopy =
    ctx.branch === "edutourism"
      ? "Program edutourism (Maghribi/Jordan)"
      : ctx.branch === "travel"
        ? "Travel experiential"
        : "Keperluan travel Bos";

  const details = [
    ctx.lead.intent && `Fokus: ${ctx.lead.intent}`,
    ctx.lead.timeline && `Timeline: ${ctx.lead.timeline}`,
    ctx.lead.budget && `Bajet: ${ctx.lead.budget}`,
  ].filter(Boolean);

  const contactLine = ctx.lead.phone
    ? `Saya akan pass ke konsultan RentasDunia di WhatsApp (${ctx.lead.phone}).`
    : "Boleh drop nombor WhatsApp untuk kami follow up segera?";

  return [
    `Ringkasan ${branchCopy}:`,
    details.length ? details.join(" · ") : "Maklumat sedang dikumpul.",
    "Kami fokus keselamatan, mutawif terlatih, dan pengalaman bermakna.",
    contactLine,
    "Klik WhatsApp bila ready untuk sambung perbualan.",
  ]
    .filter(Boolean)
    .join("\n");
}

const buildWhatsAppMessage = (ctx: ConversationContext) => {
  const pieces = [
    "Salam RentasDunia,",
    ctx.branch ? `Saya berminat untuk ${ctx.branch === "travel" ? "travel experiential" : "program edutourism"}.` : "",
    ctx.lead.intent ? `Fokus: ${ctx.lead.intent}.` : "",
    ctx.lead.timeline ? `Timeline: ${ctx.lead.timeline}.` : "",
    ctx.lead.budget ? `Bajet: ${ctx.lead.budget}.` : "",
    ctx.lead.phone ? `Nama/WhatsApp: ${ctx.lead.phone}.` : "",
  ].filter(Boolean);
  return encodeURIComponent(pieces.join(" ").trim());
};

const isLikelyFAQ = (input: string) => {
  const lower = input.toLowerCase();
  return input.includes("?") || lower.startsWith("berapa") || lower.includes("visa") || lower.includes("selamat");
};

export default function Home() {
  const [context, setContext] = useState<ConversationContext>(baseContext);
  const [currentStepId, setCurrentStepId] = useState<ConversationStepId>("branchSelection");
  const [messages, setMessages] = useState<Message[]>(() => {
    const initialMessages: Message[] = [];
    if (introStepDefinition) {
      initialMessages.push({
        id: "msg-intro",
        stepId: "intro",
        role: introStepDefinition.requiresAI ? "ai" : "system",
        text: introStepDefinition.prompt,
        meta: introStepDefinition.requiresAI ? "AI Response" : "Guided Step",
      });
    }
    if (branchStepDefinition) {
      initialMessages.push({
        id: "msg-branch",
        stepId: "branchSelection",
        role: branchStepDefinition.requiresAI ? "ai" : "system",
        text: branchStepDefinition.prompt,
        meta: branchStepDefinition.requiresAI ? "AI Response" : "Guided Step",
      });
    }
    return initialMessages;
  });
  const [input, setInput] = useState("");
  const [lastInteraction, setLastInteraction] = useState<number>(() => Date.now());
  const [currentTime, setCurrentTime] = useState<number>(() => Date.now());
  const [isProcessing, setIsProcessing] = useState(false);
  const [introLoading, setIntroLoading] = useState(true);
  const [restored, setRestored] = useState(false);
  const idCounterRef = useRef(0);
  const sessionIdRef = useRef<string>("");

  const generateMessageId = () => {
    if (typeof crypto !== "undefined" && crypto.randomUUID) {
      return crypto.randomUUID();
    }
    idCounterRef.current += 1;
    return `msg-${idCounterRef.current}`;
  };

  useEffect(() => {
    if (typeof window === "undefined") return;

    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.context && parsed.messages && parsed.currentStepId) {
          setContext(parsed.context);
          setMessages(parsed.messages);
          setCurrentStepId(parsed.currentStepId);
          setLastInteraction(parsed.lastInteraction ?? Date.now());
          sessionIdRef.current = parsed.sessionId ?? "";
          setRestored(true);
          setIntroLoading(false);
        }
      } catch (error) {
        console.warn("Failed to restore session", error);
      }
    }

    if (!sessionIdRef.current) {
      if (typeof crypto !== "undefined" && crypto.randomUUID) {
        sessionIdRef.current = crypto.randomUUID();
      } else {
        idCounterRef.current += 1;
        sessionIdRef.current = `session-${idCounterRef.current}`;
      }
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const id = window.setInterval(() => setCurrentTime(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (restored) return;

    async function fetchIntro() {
      try {
        const res = await fetch("/api/intro", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        });
        const data = await res.json();
        if (data?.intro) {
          setMessages((prev) =>
            prev.map((msg) =>
              msg.stepId === "intro"
                ? { ...msg, text: data.intro, meta: data.error ? "Fallback" : "AI Response" }
                : msg,
            ),
          );
        }
      } catch (error) {
        console.error("Intro fetch failed", error);
      } finally {
        setIntroLoading(false);
      }
    }
    fetchIntro();
  }, [restored]);

  const currentStep = useMemo(
    () => conversationSteps.find((s) => s.id === currentStepId),
    [currentStepId],
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    const payload = {
      context,
      messages,
      currentStepId,
      lastInteraction,
      sessionId: sessionIdRef.current,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  }, [context, messages, currentStepId, lastInteraction]);

  // Timeout notice (mock)
  const timedOut = currentTime - lastInteraction > INACTIVITY_TIMEOUT_MS;

  const quickOptions = useMemo(() => {
    if (!currentStep) return [] as { label: string; value: string }[];
    if (currentStep.id === "branchSelection") {
      return [
        { label: "Travel", value: "travel" },
        { label: "Edutourism", value: "edutourism" },
      ];
    }
    return [];
  }, [currentStep]);

  const canAcceptInput = Boolean(currentStep && currentStep.id !== "summary" && !timedOut && !isProcessing);

  const whatsappLink = useMemo(() => {
    const rawNumber = knowledgeBase.whatsapp_redirect?.primary_number ?? "";
    const digits = rawNumber.replace(/[^0-9]/g, "");
    if (!digits) return "";
    return `https://wa.me/${digits}?text=${buildWhatsAppMessage(context)}`;
  }, [context]);

  const appendMessage = (message: Omit<Message, "id">) => {
    setMessages((prev) => [...prev, { ...message, id: generateMessageId() }]);
  };

  const callFAQ = async (question: string, ctx: ConversationContext) => {
    if (ctx.messagesFromAI >= MAX_AI_MESSAGES) {
      appendMessage({
        role: "system",
        text: "Limit AI tercapai. Kami akan teruskan melalui WhatsApp.",
      });
      return ctx;
    }
    try {
      const res = await fetch("/api/faq", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, context: ctx }),
      });
      const data = await res.json();
      appendMessage({
        role: "ai",
        text: data?.answer ?? "(Tiada jawapan)",
        meta: data?.faq ? `FAQ: ${data.faq}` : "FAQ fallback",
      });
      const updated = { ...ctx, messagesFromAI: ctx.messagesFromAI + 1 };
      setContext(updated);
      return updated;
    } catch (error) {
      console.error("FAQ error", error);
      appendMessage({
        role: "system",
        text: "AI FAQ unavailable. Konsultan manusia akan follow up.",
      });
      return ctx;
    }
  };

  const syncLead = async (ctx: ConversationContext, summaryText: string) => {
    try {
      await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          context: ctx,
          summary: summaryText,
          source: sessionIdRef.current,
        }),
      });
    } catch (error) {
      console.error("Lead sync error", error);
      appendMessage({
        role: "system",
        text: "Lead logged locally. Pastikan CRM di-update manually.",
        meta: "Log",
      });
    }
  };

  const callSummary = async (ctx: ConversationContext) => {
    if (ctx.messagesFromAI >= MAX_AI_MESSAGES) {
      appendMessage({
        role: "system",
        text: "Limit AI tercapai. Kami akan hantar ringkasan melalui WhatsApp.",
      });
      return ctx;
    }
    try {
      const res = await fetch("/api/summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ context: ctx }),
      });
      const data = await res.json();
      const summaryText = data?.summary ?? buildSummary(ctx);
      appendMessage({
        role: "ai",
        stepId: "summary",
        text: summaryText,
        meta: data?.error ? "Summary fallback" : "AI Summary",
      });
      const increment = data?.error ? 0 : 1;
      const updated = { ...ctx, messagesFromAI: ctx.messagesFromAI + increment };
      setContext(updated);
      await syncLead(updated, summaryText);
      return updated;
    } catch (error) {
      console.error("Summary error", error);
      const fallback = buildSummary(ctx);
      appendMessage({
        role: "system",
        text: fallback,
        meta: "Manual summary",
      });
      await syncLead(ctx, fallback);
      return ctx;
    }
  };


  const handleSubmit = async (value: string) => {
    if (!currentStep || !value.trim() || isProcessing) return;
    setIsProcessing(true);

    try {
      const trimmed = value.trim();
      appendMessage({ stepId: currentStep.id, role: "user", text: trimmed });

      let baseContextUpdate: ConversationContext = {
        ...context,
        lastUserMessage: trimmed,
      };

      if (currentStep.id === "branchSelection") {
        baseContextUpdate.branch = trimmed as Branch;
      }

      if (currentStep.field) {
        baseContextUpdate.lead = {
          ...baseContextUpdate.lead,
          [currentStep.field]: trimmed,
        };
      }

      setInput("");
      setLastInteraction(currentTime);

      if (isLikelyFAQ(trimmed)) {
        baseContextUpdate = await callFAQ(trimmed, baseContextUpdate);
      }

      const nextId = getNextStep(currentStep.id, baseContextUpdate);

      if (nextId) {
        const nextStep = conversationSteps.find((s) => s.id === nextId);

        if (nextStep?.requiresAI) {
          const updated = await callSummary(baseContextUpdate);
          setCurrentStepId(nextId);
          setContext(updated);
        } else if (nextStep) {
          setContext(baseContextUpdate);
          setCurrentStepId(nextId);
          appendMessage({
            stepId: nextId,
            role: "system",
            text: nextStep.prompt,
            meta: "Guided Step",
          });
        }
      } else {
        setContext(baseContextUpdate);
      }
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fdfaf5] px-4 py-10 text-slate-900">
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 lg:flex-row">
        <section className="flex w-full flex-col gap-6 rounded-3xl border border-amber-100 bg-white/90 p-6 shadow-sm lg:max-w-sm">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-amber-600">RentasDunia</p>
            <h1 className="mt-2 text-3xl font-semibold leading-tight">
              AI Lead Advisor yang mesra & fokus keselamatan.
            </h1>
            <p className="mt-4 text-sm text-slate-500">
              Conversational flow untuk warm up leads sebelum redirect ke WhatsApp. Tulis skrip natural,
              kumpul info penting satu-persatu, dan minimise kos AI.
            </p>
            {introLoading && <p className="mt-2 text-xs text-amber-600">Memuat intro AI…</p>}
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
              <p className="text-xs uppercase tracking-wide text-slate-500">AI Budget</p>
              <p className="mt-2 text-2xl font-semibold">≤ {MAX_AI_MESSAGES} msg</p>
              <p className="text-xs text-slate-500">Per sesi</p>
            </div>
            <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
              <p className="text-xs uppercase tracking-wide text-slate-500">Timeout</p>
              <p className="mt-2 text-2xl font-semibold">10 min</p>
              <p className="text-xs text-slate-500">Inactivity</p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4 text-sm">
            <p className="font-semibold">Lead Snapshot</p>
            <dl className="mt-3 space-y-2 text-xs text-slate-500">
              <div className="flex justify-between">
                <dt>Branch</dt>
                <dd className="font-medium text-slate-800">{context.branch ?? "Belum pilih"}</dd>
              </div>
              <div className="flex justify-between">
                <dt>Intent</dt>
                <dd className="font-medium text-slate-800">{context.lead.intent ?? "—"}</dd>
              </div>
              <div className="flex justify-between">
                <dt>Timeline</dt>
                <dd className="font-medium text-slate-800">{context.lead.timeline ?? "—"}</dd>
              </div>
              <div className="flex justify-between">
                <dt>Budget</dt>
                <dd className="font-medium text-slate-800">{context.lead.budget ?? "—"}</dd>
              </div>
              <div className="flex justify-between">
                <dt>Nama/WhatsApp</dt>
                <dd className="font-medium text-slate-800">{context.lead.phone ?? "—"}</dd>
              </div>
            </dl>
          </div>

          <div className="rounded-2xl border border-dashed border-amber-200 p-4 text-xs text-slate-500">
            <p className="font-semibold text-slate-700">Knowledge Base</p>
            <p>Isi `src/knowledge/rentasdunia.json` untuk latar syarikat, keselamatan, itinerary, kos, visa & FAQ.</p>
          </div>

          <div className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-500 to-rose-500 p-4 text-white">
            <p className="text-xs uppercase tracking-[0.3em] text-white/70">CTA akhir</p>
            <p className="mt-2 text-lg font-semibold">
              {knowledgeBase.whatsapp_redirect?.cta_text ?? "WhatsApp Konsultan"}
            </p>
            <p className="text-xs text-white/80">
              Auto-populate mesej dengan ringkasan lead supaya konsultan boleh sambung cepat.
            </p>
            {whatsappLink ? (
              <a
                href={whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 block rounded-full bg-white/90 py-2 text-center text-sm font-semibold text-amber-600 transition hover:bg-white"
              >
                Chat di WhatsApp
              </a>
            ) : (
              <button
                className="mt-4 w-full rounded-full bg-white/30 py-2 text-sm font-semibold text-white"
                disabled
              >
                Set nombor WhatsApp dalam KB
              </button>
            )}
          </div>
        </section>

        <section className="flex-1 rounded-3xl border border-slate-100 bg-white p-6 shadow-sm">
          <header className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-amber-600">Demo chat</p>
              <h2 className="text-2xl font-semibold">Penasihat RentasDunia</h2>
              <p className="text-sm text-slate-500">Persona: mesra, sopan, yakin, highlight keselamatan.</p>
            </div>
            <div className="rounded-full border border-emerald-200 bg-emerald-50 px-4 py-1 text-xs font-medium text-emerald-700">
              Session ID: {sessionIdRef.current ? `${sessionIdRef.current.slice(0, 8)}…` : "loading"}
            </div>
          </header>

          <div className="mt-4 flex h-[560px] flex-col rounded-2xl border border-slate-100 bg-slate-50">
            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
              {messages.map((msg) => (
                <div key={msg.id} className="flex flex-col gap-1">
                  <div
                    className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      msg.role === "user"
                        ? "self-end bg-amber-500 text-white"
                        : msg.role === "ai"
                          ? "self-start bg-white text-slate-900 shadow"
                          : "self-start bg-slate-200 text-slate-700"
                    }`}
                  >
                    {msg.text.split("\n").map((line, idx) => (
                      <p key={idx}>{line}</p>
                    ))}
                  </div>
                  {msg.meta && msg.role !== "user" && (
                    <span className="text-xs text-slate-400">{msg.meta}</span>
                  )}
                </div>
              ))}
            </div>

            <div className="border-t border-slate-200 bg-white/80 px-5 py-4">
              {timedOut ? (
                <p className="text-sm text-red-500">
                  Sesi tamat selepas 10 minit tidak aktif. Refresh untuk mula semula.
                </p>
              ) : canAcceptInput ? (
                <form
                  className="space-y-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSubmit(input);
                  }}
                >
                  {quickOptions.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {quickOptions.map((option) => (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() => handleSubmit(option.value)}
                          className="rounded-full border border-amber-400/70 px-4 py-1 text-xs font-semibold text-amber-700 transition hover:bg-amber-50"
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2">
                    <input
                      className="flex-1 border-none bg-transparent text-sm focus:outline-none"
                      placeholder={currentStep?.field === "phone" ? "Contoh: Anas | +60xx" : "Tulis jawapan di sini"}
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      disabled={isProcessing}
                    />
                    <button
                      type="submit"
                      className="rounded-full bg-amber-500 px-4 py-1 text-sm font-semibold text-white disabled:opacity-40"
                      disabled={!input.trim() || isProcessing}
                    >
                      {isProcessing ? "Sebentar…" : "Hantar"}
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                    <span>
                      AI usage: {context.messagesFromAI}/{MAX_AI_MESSAGES}
                    </span>
                    <span>Timeout: 10 min inactivity</span>
                    {isProcessing && <span className="text-amber-600">AI sedang proses…</span>}
                  </div>
                </form>
              ) : (
                <div className="space-y-3 text-sm text-amber-700">
                  <p>Ringkasan siap. Klik WhatsApp untuk sambung dengan konsultan manusia.</p>
                  {whatsappLink ? (
                    <a
                      href={whatsappLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center rounded-full bg-amber-500 px-4 py-2 text-xs font-semibold text-white"
                    >
                      Buka WhatsApp
                    </a>
                  ) : (
                    <p className="text-xs text-slate-400">Set nombor WhatsApp dalam knowledge base.</p>
                  )}
                  <p className="text-xs text-slate-500">Automation: log lead + redirect WhatsApp.</p>
                </div>
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
