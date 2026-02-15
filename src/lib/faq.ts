import { FAQEntry, knowledgeBase } from "@/lib/knowledge";

const MIN_SIMILARITY = 0.25;

const normalize = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9\u00C0-\u017F\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const tokenize = (text: string) => normalize(text).split(" ").filter(Boolean);

const similarity = (a: string, b: string) => {
  if (!a || !b) return 0;
  if (a === b) return 1;
  const tokensA = new Set(tokenize(a));
  const tokensB = new Set(tokenize(b));
  if (tokensA.size === 0 || tokensB.size === 0) return 0;

  let overlap = 0;
  tokensA.forEach((token) => {
    if (tokensB.has(token)) overlap += 1;
  });

  return overlap / Math.min(tokensA.size, tokensB.size);
};

export interface FAQMatchResult {
  entry: FAQEntry;
  similarity: number;
}

export function findBestFAQ(question: string): FAQMatchResult | null {
  const normalizedQuestion = normalize(question);
  let best: FAQMatchResult | null = null;

  knowledgeBase.faq_list.forEach((entry) => {
    const score = similarity(normalizedQuestion, entry.question);
    if (!best || score > best.similarity) {
      best = { entry, similarity: score };
    }
  });

  if (best && best.similarity >= MIN_SIMILARITY) {
    return best;
  }
  return null;
}
