import knowledgeData from "@/knowledge/rentasdunia.json";

export type KnowledgeBase = typeof knowledgeData;

export const knowledgeBase: KnowledgeBase = knowledgeData;

export type FAQEntry = KnowledgeBase["faq_list"][number];
