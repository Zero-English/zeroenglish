export type ConversationLevel = "beginner" | "intermediate";
export type ConversationTone = "casual" | "formal" | "neutral" | "religious";

export interface ConversationItem {
  id: number;
  category: string;
  slug: string;
  level: ConversationLevel;
  tone: ConversationTone;
  tags: string[];
  english: string;
  bangla: string;
  pronunciation: string;
  replies: string[];
  usageNote: string;
  avoidNote: string;
  isCommon: boolean;
}

export const CONVERSATION_TONES: ConversationTone[] = [
  "casual",
  "formal",
  "neutral",
  "religious",
];

export const CONVERSATION_LEVELS: ConversationLevel[] = [
  "beginner",
  "intermediate",
];

export function categoryToSlug(category: string): string {
  return category
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
