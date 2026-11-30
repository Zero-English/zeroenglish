import grammarDataRaw from "@/data/grammar.json";
import type {
  GrammarCategory,
  GrammarLesson,
  GrammarData,
} from "@/types/grammar";

export const grammarData: GrammarData = grammarDataRaw as unknown as GrammarData;

export function getAllCategories(): GrammarCategory[] {
  return grammarData.categories;
}

export function getCategoryById(id: string): GrammarCategory | undefined {
  return grammarData.categories.find(
    (c) => c.id.toLowerCase() === id.toLowerCase(),
  );
}

export function getAllLessons(): GrammarLesson[] {
  return grammarData.lessons;
}

export function getLessonById(id: string): GrammarLesson | undefined {
  return grammarData.lessons.find(
    (l) => l.id.toLowerCase() === id.toLowerCase(),
  );
}

export function getLessonsByCategory(catId: string): GrammarLesson[] {
  const ids = grammarData.catLessons[catId.toLowerCase()] || [];
  const map = new Map(grammarData.lessons.map((l) => [l.id, l]));
  return ids.map((id) => map.get(id)).filter((l): l is GrammarLesson => Boolean(l));
}

export function getNextLesson(lessonId: string): GrammarLesson | null {
  const orderedList: GrammarLesson[] = [];
  const lessonMap = new Map(grammarData.lessons.map((l) => [l.id, l]));
  for (const cat of grammarData.categories) {
    const ids = grammarData.catLessons[cat.id] || [];
    for (const id of ids) {
      const found = lessonMap.get(id);
      if (found) orderedList.push(found);
    }
  }

  const idx = orderedList.findIndex(
    (l) => l.id.toLowerCase() === lessonId.toLowerCase(),
  );
  if (idx >= 0 && idx < orderedList.length - 1) {
    return orderedList[idx + 1];
  }
  return null;
}
