import { cache } from "react";
import prisma, { withPrismaRetry } from "@/utils/prisma";
import { formatCategoryLabel, mainCategoryLabel } from "@/lib/category";
import { isLevelLive } from "@/lib/level-copy";
import type { Prisma } from "@/generated/prisma/client";
import type { Levels } from "@/generated/prisma/enums";

export type Word = {
  id: number;
  word: string;
  meaningBn: string[];
  definitionEn: string;
  definitionBn: string;
  examplesEn: string[];
  examples_bn: string[];
  synonyms: string[];
  antonyms: string[];
  level: "A1" | "A2" | "B1" | "B2" | "C1" | "C2";
  category: string;
  wordType: string[];
};

export const VALID_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;

export type LevelCode = (typeof VALID_LEVELS)[number];

export function isValidLevel(value: string): value is LevelCode {
  return (VALID_LEVELS as readonly string[]).includes(value.toUpperCase());
}

export type LevelPageSort = "default" | "az" | "za";

const SORT_VALUES: readonly LevelPageSort[] = ["default", "az", "za"];

export function isLevelPageSort(value: string): value is LevelPageSort {
  return (SORT_VALUES as readonly string[]).includes(value);
}

interface DbWordRecord {
  id: number;
  word: string;
  meaningBn: string[];
  synonyms: string[];
  antonyms: string[];
  definitionEn: string;
  definitionBn: string;
  examplesEn: string[];
  examplesBn: string[];
  level: string;
  category: string;
  wordType: string[];
}

export const publicWordSelect = {
  id: true,
  word: true,
  meaningBn: true,
  synonyms: true,
  antonyms: true,
  definitionEn: true,
  definitionBn: true,
  examplesEn: true,
  examplesBn: true,
  level: true,
  category: true,
  wordType: true,
} satisfies Prisma.WordSelect;

function toPublicWord(w: DbWordRecord): Word {
  return {
    id: w.id,
    word: w.word,
    meaningBn: w.meaningBn,
    definitionEn: w.definitionEn,
    definitionBn: w.definitionBn,
    examplesEn: w.examplesEn,
    examples_bn: w.examplesBn,
    synonyms: w.synonyms,
    antonyms: w.antonyms,
    level: w.level as Word["level"],
    category: w.category,
    wordType: w.wordType,
  };
}

/**
 * Every word read here is publicly visible, so it must always be filtered with
 * `isPending: false`. Unapproved contributor submissions would otherwise leak
 * onto public pages and into the sitemap.
 */
const PUBLIC_WORD_WHERE: Prisma.WordWhereInput = { isPending: false };

const publicOrder = { id: "asc" } as const;

function sortOrder(sort: LevelPageSort): Prisma.WordOrderByWithRelationInput[] {
  switch (sort) {
    case "az":
      return [{ word: "asc" }, { id: "asc" }];
    case "za":
      return [{ word: "desc" }, { id: "asc" }];
    default:
      return [{ id: "asc" }];
  }
}

export const getPublicWordBySlug = cache(
  async (slugOrWord: string): Promise<Word | null> => {
    const raw = decodeURIComponent(slugOrWord).trim();
    if (!raw) return null;
    const normalized = raw.replace(/-/g, " ");

    const row = await withPrismaRetry(() =>
      prisma.word.findFirst({
        where: {
          ...PUBLIC_WORD_WHERE,
          OR: [
            { word: { equals: raw, mode: "insensitive" } },
            { word: { equals: normalized, mode: "insensitive" } },
          ],
        },
        select: publicWordSelect,
      })
    );

    return row ? toPublicWord(row) : null;
  }
);

export const getRelatedWords = cache(
  async (word: Word, limit = 6): Promise<Word[]> => {
    const rows = await withPrismaRetry(() =>
      prisma.word.findMany({
        where: {
          ...PUBLIC_WORD_WHERE,
          level: word.level as Levels,
          id: { not: word.id },
        },
        take: limit,
        select: publicWordSelect,
      })
    );
    return rows.map(toPublicWord);
  }
);

export type AdjacentWord = {
  id: number;
  word: string;
  level: string;
  meaningBn: string[];
};

export const getAdjacentWords = cache(
  async (
    currentId: number
  ): Promise<{ prev: AdjacentWord | null; next: AdjacentWord | null }> => {
    const [prevRow, nextRow] = await Promise.all([
      withPrismaRetry(() =>
        prisma.word.findFirst({
          where: {
            ...PUBLIC_WORD_WHERE,
            id: { lt: currentId },
          },
          orderBy: { id: "desc" },
          select: { id: true, word: true, level: true, meaningBn: true },
        })
      ),
      withPrismaRetry(() =>
        prisma.word.findFirst({
          where: {
            ...PUBLIC_WORD_WHERE,
            id: { gt: currentId },
          },
          orderBy: { id: "asc" },
          select: { id: true, word: true, level: true, meaningBn: true },
        })
      ),
    ]);

    return {
      prev: prevRow
        ? {
            id: prevRow.id,
            word: prevRow.word,
            level: prevRow.level,
            meaningBn: prevRow.meaningBn,
          }
        : null,
      next: nextRow
        ? {
            id: nextRow.id,
            word: nextRow.word,
            level: nextRow.level,
            meaningBn: nextRow.meaningBn,
          }
        : null,
    };
  }
);

export const getAllWords = cache(async (): Promise<Word[]> => {
  const words = await withPrismaRetry(() =>
    prisma.word.findMany({
      where: PUBLIC_WORD_WHERE,
      orderBy: publicOrder,
      select: publicWordSelect,
    })
  );
  return words.map(toPublicWord);
});

export const getWordsByLevel = cache(
  async (level: string): Promise<Word[]> => {
    const upper = level.toUpperCase() as Levels;
    const words = await withPrismaRetry(() =>
      prisma.word.findMany({
        where: { ...PUBLIC_WORD_WHERE, level: upper },
        orderBy: publicOrder,
        select: publicWordSelect,
      })
    );
    return words.map(toPublicWord);
  }
);

export const getPublicWordsByIds = cache(async (ids: number[]): Promise<Word[]> => {
  const uniqueIds = Array.from(new Set(ids.filter((id) => Number.isInteger(id)))).slice(0, 100);
  if (uniqueIds.length === 0) return [];

  const rows = await withPrismaRetry(() =>
    prisma.word.findMany({
      where: { ...PUBLIC_WORD_WHERE, id: { in: uniqueIds } },
      select: publicWordSelect,
    })
  );
  const wordsById = new Map(rows.map((row) => [row.id, toPublicWord(row)]));
  return uniqueIds
    .map((id) => wordsById.get(id))
    .filter((word): word is Word => Boolean(word));
});

export const getPublicWordSample = cache(async (limit = 100): Promise<Word[]> => {
  const safeLimit = Math.min(200, Math.max(1, limit));
  const rows = await withPrismaRetry(() =>
    prisma.word.findMany({
      where: PUBLIC_WORD_WHERE,
      orderBy: publicOrder,
      take: safeLimit,
      select: publicWordSelect,
    })
  );
  return rows.map(toPublicWord);
});

export const getPublicWordsForQuiz = cache(
  async ({
    levels,
    wordIds,
    excludeWordIds,
  }: {
    levels?: string[];
    wordIds?: number[];
    excludeWordIds?: number[];
  }): Promise<Word[]> => {
    const selectedLevels = (levels ?? []).filter(
      (level): level is LevelCode => level !== "Random" && isValidLevel(level)
    );
    const uniqueWordIds = Array.from(
      new Set((wordIds ?? []).filter((id) => Number.isInteger(id)))
    );
    const excludedWordIds = Array.from(
      new Set((excludeWordIds ?? []).filter((id) => Number.isInteger(id)))
    );
    const where: Prisma.WordWhereInput = {
      ...PUBLIC_WORD_WHERE,
      ...(selectedLevels.length
        ? { level: { in: selectedLevels as Levels[] } }
        : {}),
      ...(uniqueWordIds.length ? { id: { in: uniqueWordIds } } : {}),
      ...(excludedWordIds.length ? { id: { notIn: excludedWordIds } } : {}),
    };

    const rows = await withPrismaRetry(() =>
      prisma.word.findMany({
        where,
        orderBy: publicOrder,
        select: publicWordSelect,
      })
    );
    return rows.map(toPublicWord);
  }
);

export type PublicBrowseResult = {
  words: Word[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

export type PublicBrowseParams = {
  level?: string;
  page?: number;
  limit?: number;
  search?: string;
  category?: string;
  wordType?: string;
  sort?: LevelPageSort;
};

/**
 * Single source of truth for reading a slice of public words. Backs both the
 * server-rendered vocabulary pages and `/api/v1/words/browse` so a word that is
 * visible through one path is visible through the other.
 *
 * `page` is clamped to the available range, and ordering is always fully
 * deterministic so that paginating is stable.
 */
export const browsePublicWords = cache(
  async ({
    level,
    page = 1,
    limit = 10,
    search,
    category,
    wordType,
    sort = "default",
  }: PublicBrowseParams = {}): Promise<PublicBrowseResult> => {
    const safeLimit = Math.min(100, Math.max(1, limit));
    const safePage = Math.max(1, page);

    const where: Prisma.WordWhereInput = { ...PUBLIC_WORD_WHERE };
    if (level && isValidLevel(level)) where.level = level.toUpperCase() as Levels;
    if (category && category !== "all") where.category = category;
    if (wordType && wordType !== "all") {
      where.wordType = { has: wordType.toLowerCase() };
    }

    const q = search?.trim() ?? "";

    if (q) {
      const searchWhere: Prisma.WordWhereInput = {
        ...where,
        OR: [
          { word: { contains: q, mode: "insensitive" } },
          { definitionEn: { contains: q, mode: "insensitive" } },
          { definitionBn: { contains: q, mode: "insensitive" } },
          { meaningBn: { has: q } },
        ],
      };
      const total = await withPrismaRetry(() => prisma.word.count({ where: searchWhere }));
      const totalPages = Math.max(1, Math.ceil(total / safeLimit));
      const currentPage = Math.min(safePage, totalPages);
      const rows = await withPrismaRetry(() =>
        prisma.word.findMany({
          where: searchWhere,
          orderBy: sortOrder(sort),
          skip: (currentPage - 1) * safeLimit,
          take: safeLimit,
          select: publicWordSelect,
        })
      );

      return {
        words: rows.map(toPublicWord),
        total,
        page: currentPage,
        limit: safeLimit,
        totalPages,
      };
    }

    const [rows, total] = await Promise.all([
      withPrismaRetry(() =>
        prisma.word.findMany({
          where,
          orderBy: sortOrder(sort),
          skip: (safePage - 1) * safeLimit,
          take: safeLimit,
          select: publicWordSelect,
        })
      ),
      withPrismaRetry(() => prisma.word.count({ where })),
    ]);

    const totalPages = Math.max(1, Math.ceil(total / safeLimit));

    return {
      words: rows.map(toPublicWord),
      total,
      page: Math.min(safePage, totalPages),
      limit: safeLimit,
      totalPages,
    };
  }
);

export type LevelCategoryStat = {
  category: string;
  count: number;
};

export type LevelAggregate = {
  level: string;
  total: number;
  categoryCount: number;
  categories: string[];
  categoryLabel: string;
};

const getLevelCategoryStats = cache(
  async (level: string): Promise<LevelCategoryStat[]> => {
    try {
      const grouped = await withPrismaRetry(() =>
        prisma.word.groupBy({
          by: ["category"],
          where: { ...PUBLIC_WORD_WHERE, level: level.toUpperCase() as Levels },
          _count: { _all: true },
        })
      );
      return grouped
        .map((row) => ({ category: row.category, count: row._count._all }))
        .sort((a, b) => b.count - a.count || a.category.localeCompare(b.category));
    } catch {
      return [];
    }
  }
);

/**
 * Level-wide totals for the hero card. Derived from a single aggregate query so
 * the server render never has to load a whole level into memory.
 */
export const getLevelAggregate = cache(
  async (level: string): Promise<LevelAggregate> => {
    const stats = await getLevelCategoryStats(level);

    return {
      level: level.toUpperCase(),
      total: stats.reduce((sum, s) => sum + s.count, 0),
      categoryCount: stats.length,
      categories: stats.map((s) => s.category).sort(),
      categoryLabel: mainCategoryLabel(
        stats.map((s) => ({ category: s.category }))
      ),
    };
  }
);

/**
 * The most recent edit to any public word in a level. Used for the sitemap's
 * `lastmod`, which must reflect real content changes rather than build time.
 * Returns null when a level has no words, so callers can omit the field
 * instead of inventing a date.
 */
export const getLevelLastModified = cache(
  async (level: string): Promise<Date | null> => {
    try {
      const res = await withPrismaRetry(() =>
        prisma.word.aggregate({
          _max: { updatedAt: true },
          where: { ...PUBLIC_WORD_WHERE, level: level.toUpperCase() as Levels },
        })
      );
      return res._max.updatedAt ?? null;
    } catch {
      return null;
    }
  }
);

/**
 * Just the ids for a level. Lets the client scope its locally stored
 * learned/bookmarked set to this level without downloading the word bank.
 */
export const getLevelWordIds = cache(async (level: string): Promise<number[]> => {
  try {
    const rows = await withPrismaRetry(() =>
      prisma.word.findMany({
        where: { ...PUBLIC_WORD_WHERE, level: level.toUpperCase() as Levels },
        select: { id: true },
        orderBy: { id: "asc" },
      })
    );
    return rows.map((row) => row.id);
  } catch {
    return [];
  }
});

export const getLevelWordIdMap = cache(async (): Promise<Record<string, number[]>> => {
  const map: Record<string, number[]> = {
    A1: [],
    A2: [],
    B1: [],
    B2: [],
    C1: [],
    C2: [],
  };
  try {
    const rows = await withPrismaRetry(() =>
      prisma.word.findMany({
        where: PUBLIC_WORD_WHERE,
        select: { id: true, level: true },
        orderBy: { id: "asc" },
      })
    );
    for (const row of rows) {
      if (map[row.level]) {
        map[row.level].push(row.id);
      }
    }
    return map;
  } catch {
    return map;
  }
});

export interface LevelStatItem {
  level: LevelCode;
  count: number;
}

export const getLevelStats = cache(async (): Promise<LevelStatItem[]> => {
  try {
    const grouped = await withPrismaRetry(() =>
      prisma.word.groupBy({
        by: ["level"],
        where: PUBLIC_WORD_WHERE,
        _count: { _all: true },
      })
    );
    const counts = new Map(grouped.map((row) => [row.level, row._count._all]));
    return VALID_LEVELS.map((level) => ({ level, count: counts.get(level) ?? 0 }));
  } catch {
    return VALID_LEVELS.map((level) => ({ level, count: 0 }));
  }
});

/**
 * The numbers the About page and its `Dataset` schema quote.
 *
 * These are counted at request time rather than hardcoded, because a stat that
 * drifts away from the database is worse than no stat at all. The same
 * `isPending: false` filter as the public word queries is applied, so pending
 * submissions are never counted as published content.
 */
export const getAboutFacts = cache(async () => {
  try {
    const [levelStats, categories, wordTotal, approvedQuestions, users, blogs] =
      await withPrismaRetry(() =>
        Promise.all([
          getLevelStats(),
          prisma.word.groupBy({
            by: ["category"],
            where: PUBLIC_WORD_WHERE,
            _count: { _all: true },
          }),
          prisma.word.count({ where: PUBLIC_WORD_WHERE }),
          prisma.quizQuestion.count({ where: { isPending: false } }),
          prisma.user.count(),
          prisma.blog.count({ where: { published: true } }),
        ])
      );

    const categoryCounts = new Map(
      categories.map((row) => [row.category, row._count._all])
    );
    const oxford3000 = categoryCounts.get("Oxford3000") ?? 0;
    const oxford5000 = categoryCounts.get("Oxford5000") ?? 0;

    return {
      wordTotal,
      approvedQuestions,
      users,
      publishedBlogs: blogs,
      levelCounts: levelStats,
      oxford3000,
      oxford5000,
      // Words whose category is neither Oxford list, e.g. the single `Random`
      // entry. Stated explicitly on /about rather than left as an unexplained
      // gap in the arithmetic.
      unsourced: Math.max(0, wordTotal - oxford3000 - oxford5000),
      // Same threshold the level pages and sitemap use, so "live levels" means
      // one thing across the site.
      liveLevels: levelStats.filter((s) => isLevelLive(s.count)).length,
    };
  } catch {
    return {
      wordTotal: 0,
      approvedQuestions: 0,
      users: 0,
      publishedBlogs: 0,
      levelCounts: VALID_LEVELS.map((level) => ({ level, count: 0 })),
      oxford3000: 0,
      oxford5000: 0,
      unsourced: 0,
      liveLevels: 0,
    };
  }
});

export type VocabularyFacetLevel = {
  level: string;
  total: number;
};

export type VocabularyFacetGroup = {
  category: string;
  label: string;
  total: number;
  levels: VocabularyFacetLevel[];
};

export type VocabularyFacets = {
  totalWords: number;
  categoryCount: number;
  levelCount: number;
  categoryLabel: string;
  groups: VocabularyFacetGroup[];
};

const LEVEL_ORDER = new Map<string, number>(
  VALID_LEVELS.map((level, index) => [level, index])
);

/**
 * Compact category/level rollup for the vocabulary hub, so the level links are
 * present in the server HTML without shipping the whole word bank.
 */
export const getVocabularyFacets = cache(async (): Promise<VocabularyFacets> => {
  try {
    const grouped = await withPrismaRetry(() =>
      prisma.word.groupBy({
        by: ["level", "category"],
        where: PUBLIC_WORD_WHERE,
        _count: { _all: true },
      })
    );

    const byCategory = new Map<
      string,
      { label: string; total: number; levels: VocabularyFacetLevel[] }
    >();
    let totalWords = 0;
    const levelTotals = new Set<string>();

    for (const row of grouped) {
      const category = row.category || "Oxford5000";
      const entry = byCategory.get(category) ?? {
        label: formatCategoryLabel(category),
        total: 0,
        levels: [],
      };
      entry.total += row._count._all;
      entry.levels.push({ level: row.level, total: row._count._all });
      byCategory.set(category, entry);
      totalWords += row._count._all;
      levelTotals.add(row.level);
    }

    const sortedGroups = Array.from(byCategory.entries())
      .sort((a, b) => b[1].total - a[1].total)
      .map(([category, entry]) => ({
        category,
        label: entry.label,
        total: entry.total,
        levels: entry.levels
          .filter((l) => l.total > 0)
          .sort(
            (a, b) =>
              (LEVEL_ORDER.get(a.level) ?? 99) - (LEVEL_ORDER.get(b.level) ?? 99)
          ),
      }));

    return {
      totalWords,
      categoryCount: byCategory.size,
      levelCount: levelTotals.size,
      categoryLabel: mainCategoryLabel(
        Array.from(byCategory.keys()).map((category) => ({ category }))
      ),
      groups: sortedGroups,
    };
  } catch {
    return {
      totalWords: 0,
      categoryCount: 0,
      levelCount: 0,
      categoryLabel: "Oxford 5000",
      groups: [],
    };
  }
});
