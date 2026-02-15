export type Branch = "travel" | "edutourism";
export type ConversationStepId =
  | "intro"
  | "branchSelection"
  | "travel.intent"
  | "travel.timeline"
  | "travel.budget"
  | "travel.contact"
  | "edutourism.level"
  | "edutourism.timeline"
  | "edutourism.budget"
  | "edutourism.contact"
  | "summary";

export interface ConversationStep {
  id: ConversationStepId;
  prompt: string;
  helperText?: string;
  field?: "name" | "phone" | "budget" | "timeline" | "groupSize" | "intent";
  branch?: Branch | "all";
  next?: ConversationStepId | ((ctx: ConversationContext) => ConversationStepId);
  requiresAI?: boolean;
}

export interface ConversationContext {
  branch?: Branch;
  messagesFromAI: number;
  lead: {
    name?: string;
    phone?: string;
    budget?: string;
    timeline?: string;
    groupSize?: string;
    intent?: string;
  };
  lastUserMessage?: string;
}

export const MAX_AI_MESSAGES = 10;
export const INACTIVITY_TIMEOUT_MS = 10 * 60 * 1000;

export const conversationSteps: ConversationStep[] = [
  {
    id: "intro",
    prompt:
      "Terima kasih kerana berminat dengan RentasDunia 😊\nBos berminat travel experiential atau edutourism pelajar?",
    helperText: "AI call (intro)",
    requiresAI: true,
    next: "branchSelection",
  },
  {
    id: "branchSelection",
    prompt: "Pilih fokus: Travel biasa atau Edutourism?",
  },
  {
    id: "travel.intent",
    branch: "travel",
    prompt:
      "Awesome! Kami fokus travel selamat + meaningful di Maghribi/Jordan. Bos travel dengan keluarga, korporat, atau ziarah?",
    field: "intent",
    helperText: "short explanation sebelum tanya",
    next: "travel.timeline",
  },
  {
    id: "travel.timeline",
    branch: "travel",
    prompt: "Bila target travel? Bulan apa dan fleksibiliti tarikh macam mana?",
    field: "timeline",
    next: "travel.budget",
  },
  {
    id: "travel.budget",
    branch: "travel",
    prompt: "Boleh share anggaran bajet per pax? Saya boleh propose itinerary sesuai range tu.",
    field: "budget",
    next: "travel.contact",
  },
  {
    id: "travel.contact",
    branch: "travel",
    prompt: "Nama & WhatsApp (supaya konsultan kami boleh follow up mesra)?",
    field: "phone",
    helperText: "collect gradually; UI boleh pecah nama & phone",
    next: "summary",
  },
  {
    id: "edutourism.level",
    branch: "edutourism",
    prompt:
      "Program edutourism kami bantu pelajar faham budaya dan bahasa Arab. Level apa (sekolah menengah / universiti / lain)?",
    field: "intent",
    next: "edutourism.timeline",
  },
  {
    id: "edutourism.timeline",
    branch: "edutourism",
    prompt: "Bila target tarikh? Ada jadual akademik tertentu?",
    field: "timeline",
    next: "edutourism.budget",
  },
  {
    id: "edutourism.budget",
    branch: "edutourism",
    prompt: "Budget per student macam mana? Ini bantu saya suai modul & penginapan.",
    field: "budget",
    next: "edutourism.contact",
  },
  {
    id: "edutourism.contact",
    branch: "edutourism",
    prompt: "Boleh share nama & WhatsApp PIC? Konsultan akademik kami akan hubungi.",
    field: "phone",
    next: "summary",
  },
  {
    id: "summary",
    prompt:
      "AI call (summary): rumuskan niat, timeline, bajet, highlight value RentasDunia dan CTA WhatsApp.",
    requiresAI: true,
  },
];

export function getNextStep(current: ConversationStepId, ctx: ConversationContext): ConversationStepId | null {
  const step = conversationSteps.find((s) => s.id === current);
  if (!step) return null;
  if (typeof step.next === "function") {
    return step.next(ctx);
  }
  return step.next ?? null;
}
