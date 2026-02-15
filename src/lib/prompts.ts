import { knowledgeBase } from "@/lib/knowledge";
import type { ConversationContext } from "@/lib/conversationFlow";
import type { FAQEntry } from "@/lib/knowledge";

export function buildKnowledgeSummary() {
  const company = knowledgeBase.company_profile;
  const focus = knowledgeBase.focus_niche;
  const safety = knowledgeBase.safety_info;
  const advantages = knowledgeBase.comparative_advantages;

  return `Company: ${company.name}
Mission: ${company.mission}
Focus travel: ${focus.travel}
Focus edutourism: ${focus.edutourism}
Safety: ${safety.general}
Advantages: ${advantages.join("; ")}`;
}

export function buildFAQPrompt(faq: FAQEntry, question: string) {
  const sections: string[] = [];
  sections.push(`Question: ${question}`);
  sections.push(`Canonical FAQ: ${faq.question}`);
  sections.push(`Reference Answer: ${faq.answer}`);
  sections.push(`Tags: ${faq.tags?.join(", ") ?? "n/a"}`);

  if (faq.tags?.includes("safety_info")) {
    sections.push(`Safety context: ${knowledgeBase.safety_info.general}`);
  }
  if (faq.tags?.includes("maghribi")) {
    sections.push(`Maghribi specifics: ${knowledgeBase.safety_info.maghribi}`);
  }
  if (faq.tags?.includes("jordan")) {
    sections.push(`Jordan specifics: ${knowledgeBase.safety_info.jordan}`);
  }
  if (faq.tags?.includes("visa_process")) {
    sections.push(`Visa info: ${JSON.stringify(knowledgeBase.visa_process)}`);
  }

  return sections.join("\n\n");
}

export function buildSummaryPrompt(ctx: ConversationContext) {
  const branch = ctx.branch ?? "unknown";
  const lead = ctx.lead;
  const itinerary = knowledgeBase.itinerary_sample.find((item) => item.type === branch);
  const costing = knowledgeBase.costing[branch as keyof typeof knowledgeBase.costing];

  return `Branch: ${branch}
Intent: ${lead.intent ?? "n/a"}
Timeline: ${lead.timeline ?? "n/a"}
Budget: ${lead.budget ?? "n/a"}
Contact: ${lead.phone ?? "n/a"}
Suggested itinerary: ${JSON.stringify(itinerary)}
Cost guidance: ${JSON.stringify(costing)}
Comparative advantages: ${knowledgeBase.comparative_advantages.join("; ")}`;
}
