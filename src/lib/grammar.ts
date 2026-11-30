import {
  getAllCategories as storeGetAllCategories,
  getCategoryById as storeGetCategoryById,
  getAllLessons,
  getLessonById,
} from "./grammar-store";
import type { GrammarCategory, GrammarLesson } from "@/types/grammar";

export type { GrammarCategory, GrammarLesson };
export type GrammarRule = GrammarLesson;

export function getAllSections(): any[] {
  return [];
}

export function getSectionBySlug(_slug: string): any {
  return undefined;
}

export function getAllCategories(): GrammarCategory[] {
  return storeGetAllCategories();
}

export function getCategoryById(id: string): GrammarCategory | undefined {
  return storeGetCategoryById(id);
}

export function getCategoryBySlug(slug: string): GrammarCategory | undefined {
  return storeGetCategoryById(slug);
}

export function getCategoryNavigation(
  rules: GrammarLesson[],
  currentRuleSlug: string
): {
  prevRule: GrammarLesson | null;
  nextRule: GrammarLesson | null;
  totalRules: number;
  currentIndex: number;
} {
  const currentIndex = rules.findIndex((r) => r.id === currentRuleSlug);

  if (currentIndex === -1) {
    return { prevRule: null, nextRule: null, totalRules: rules.length, currentIndex: -1 };
  }

  const prevRule = currentIndex > 0 ? rules[currentIndex - 1] : null;
  const nextRule = currentIndex < rules.length - 1 ? rules[currentIndex + 1] : null;

  return {
    prevRule,
    nextRule,
    totalRules: rules.length,
    currentIndex: currentIndex + 1,
  };
}

export function searchRules(
  rules: GrammarLesson[],
  {
    query = "",
    categoryId,
  }: {
    query?: string;
    difficulty?: string;
    categoryId?: string;
  }
): GrammarLesson[] {
  const normalizedQuery = query.toLowerCase().trim();

  return rules.filter((rule) => {
    if (categoryId && categoryId !== "All" && rule.cat !== categoryId) {
      return false;
    }

    if (!normalizedQuery) return true;

    const matchesTitle = rule.title.toLowerCase().includes(normalizedQuery);
    const matchesBn = rule.bn.toLowerCase().includes(normalizedQuery);

    return matchesTitle || matchesBn;
  });
}
