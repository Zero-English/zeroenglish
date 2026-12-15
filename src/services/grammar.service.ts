import prisma from "@/utils/prisma";
import logger from "@/utils/logger";
import { Prisma } from "@/generated/prisma/client";
import type {
  GrammarCategoryInput,
  GrammarCategoryUpdateInput,
  GrammarLessonInput,
  GrammarLessonUpdateInput,
  BulkGrammarRuleUpdateInput,
} from "@/utils/validation/zod";
import type {
  GrammarCategory,
  GrammarLesson,
  GrammarData,
} from "@/types/grammar";

// ==========================================
// Learner & Public Queries
// ==========================================

export async function getGrammarCategories() {
  try {
    const categories = await prisma.grammarCategory.findMany({
      where: { isPublished: true },
      orderBy: { order: "asc" },
      include: {
        lessons: {
          where: { isPublished: true },
          orderBy: { order: "asc" },
          select: {
            id: true,
            slug: true,
            title: true,
            titleBn: true,
            level: true,
            mins: true,
            order: true,
          },
        },
        _count: {
          select: { lessons: { where: { isPublished: true } } },
        },
      },
    });
    return categories;
  } catch (error) {
    logger.error("Failed to fetch grammar categories", { error });
    return [];
  }
}

export async function getGrammarCategoryBySlug(slug: string) {
  try {
    const category = await prisma.grammarCategory.findUnique({
      where: { slug },
      include: {
        lessons: {
          where: { isPublished: true },
          orderBy: { order: "asc" },
          select: {
            id: true,
            slug: true,
            title: true,
            titleBn: true,
            level: true,
            mins: true,
            order: true,
          },
        },
      },
    });
    return category;
  } catch (error) {
    logger.error("Failed to fetch grammar category by slug", { slug, error });
    return null;
  }
}

export async function getGrammarLessonBySlug(slug: string) {
  try {
    const lesson = await prisma.grammarLesson.findUnique({
      where: { slug },
      include: {
        category: {
          select: {
            id: true,
            slug: true,
            name: true,
            nameBn: true,
            color: true,
          },
        },
      },
    });

    if (!lesson) return null;

    // Find next lesson in order
    const nextLesson = await prisma.grammarLesson.findFirst({
      where: {
        isPublished: true,
        order: { gt: lesson.order },
      },
      orderBy: { order: "asc" },
      select: {
        id: true,
        slug: true,
        title: true,
        titleBn: true,
        level: true,
        mins: true,
      },
    });

    return {
      ...lesson,
      nextLesson,
    };
  } catch (error) {
    logger.error("Failed to fetch grammar lesson by slug", { slug, error });
    return null;
  }
}

export async function getGrammarCategoryWithLessons(
  slug: string
): Promise<{ category: GrammarCategory; lessons: GrammarLesson[] } | null> {
  try {
    const category = await prisma.grammarCategory.findUnique({
      where: { slug },
      include: {
        lessons: {
          where: { isPublished: true },
          orderBy: { order: "asc" },
        },
      },
    });

    if (!category) return null;

    const formattedCategory: GrammarCategory = {
      id: category.slug,
      name: category.name,
      bn: category.nameBn,
      color: category.color,
      desc: category.desc,
      topics: category.topics,
      icon: category.icon,
    };

    const formattedLessons: GrammarLesson[] = category.lessons.map((l) => ({
      id: l.slug,
      cat: category.slug,
      title: l.title,
      bn: l.titleBn,
      level: l.level,
      mins: l.mins,
      whenUse: (l.whenUse || []) as any,
      patterns: (l.patterns || []) as any,
      speaking: (l.speaking || []) as any,
      mistakes: (l.mistakes || []) as any,
      quiz: (l.quiz || []) as any,
    }));

    return {
      category: formattedCategory,
      lessons: formattedLessons,
    };
  } catch (error) {
    logger.error("Failed to fetch grammar category with lessons", { slug, error });
    return null;
  }
}

export async function getGrammarLessonWithContext(slug: string): Promise<{
  lesson: GrammarLesson;
  category: GrammarCategory;
  nextLesson: GrammarLesson | null;
} | null> {
  try {
    const lesson = await prisma.grammarLesson.findUnique({
      where: { slug },
      include: {
        category: true,
      },
    });

    if (!lesson || !lesson.category) return null;

    const formattedCategory: GrammarCategory = {
      id: lesson.category.slug,
      name: lesson.category.name,
      bn: lesson.category.nameBn,
      color: lesson.category.color,
      desc: lesson.category.desc,
      topics: lesson.category.topics,
      icon: lesson.category.icon,
    };

    const formattedLesson: GrammarLesson = {
      id: lesson.slug,
      cat: lesson.category.slug,
      title: lesson.title,
      bn: lesson.titleBn,
      level: lesson.level,
      mins: lesson.mins,
      whenUse: (lesson.whenUse || []) as any,
      patterns: (lesson.patterns || []) as any,
      speaking: (lesson.speaking || []) as any,
      mistakes: (lesson.mistakes || []) as any,
      quiz: (lesson.quiz || []) as any,
    };

    // Find next lesson by ordering
    const next = await prisma.grammarLesson.findFirst({
      where: {
        isPublished: true,
        order: { gt: lesson.order },
      },
      orderBy: { order: "asc" },
      include: {
        category: true,
      },
    });

    let nextLesson: GrammarLesson | null = null;
    if (next && next.category) {
      nextLesson = {
        id: next.slug,
        cat: next.category.slug,
        title: next.title,
        bn: next.titleBn,
        level: next.level,
        mins: next.mins,
        whenUse: (next.whenUse || []) as any,
        patterns: (next.patterns || []) as any,
        speaking: (next.speaking || []) as any,
        mistakes: (next.mistakes || []) as any,
        quiz: (next.quiz || []) as any,
      };
    }

    return {
      lesson: formattedLesson,
      category: formattedCategory,
      nextLesson,
    };
  } catch (error) {
    logger.error("Failed to fetch grammar lesson with context", { slug, error });
    return null;
  }
}

// Fetch all database categories and lessons formatted for store compatibility
export async function getAllGrammarDbData() {
  try {
    const [categories, lessons] = await Promise.all([
      prisma.grammarCategory.findMany({
        where: { isPublished: true },
        orderBy: { order: "asc" },
      }),
      prisma.grammarLesson.findMany({
        where: { isPublished: true },
        orderBy: { order: "asc" },
        include: {
          category: {
            select: { slug: true },
          },
        },
      }),
    ]);

    const catLessons: Record<string, string[]> = {};
    for (const c of categories) {
      catLessons[c.slug] = [];
    }

    const formattedLessons = lessons.map((l) => {
      const catSlug = l.category?.slug || "";
      if (catLessons[catSlug]) {
        catLessons[catSlug].push(l.slug);
      }
      return {
        id: l.slug,
        cat: catSlug,
        title: l.title,
        bn: l.titleBn,
        level: l.level,
        mins: l.mins,
        order: l.order,
        whenUse: l.whenUse as any,
        patterns: l.patterns as any,
        speaking: l.speaking as any,
        mistakes: l.mistakes as any,
        quiz: l.quiz as any,
      };
    });

    const formattedCategories = categories.map((c) => ({
      id: c.slug,
      name: c.name,
      bn: c.nameBn,
      color: c.color,
      desc: c.desc,
      topics: c.topics,
      icon: c.icon,
      order: c.order,
    }));

    return {
      categories: formattedCategories,
      lessons: formattedLessons,
      catLessons,
    };
  } catch (error) {
    logger.error("Failed to fetch all grammar db data", { error });
    return null;
  }
}

// ==========================================
// User Progress & Bookmarks
// ==========================================

export async function getUserGrammarProgress(userId: number) {
  try {
    const progress = await prisma.userGrammarProgress.findMany({
      where: { userId },
      include: {
        lesson: {
          select: {
            id: true,
            slug: true,
            title: true,
          },
        },
      },
    });
    return progress;
  } catch (error) {
    logger.error("Failed to fetch user grammar progress", { userId, error });
    return [];
  }
}

export async function toggleLessonBookmark(userId: number, lessonIdOrSlug: number | string) {
  try {
    let lessonId: number;
    if (typeof lessonIdOrSlug === "string") {
      const lesson = await prisma.grammarLesson.findUnique({
        where: { slug: lessonIdOrSlug },
        select: { id: true },
      });
      if (!lesson) throw new Error("Lesson not found");
      lessonId = lesson.id;
    } else {
      lessonId = lessonIdOrSlug;
    }

    const existing = await prisma.userGrammarBookmark.findUnique({
      where: {
        userId_lessonId: { userId, lessonId },
      },
    });

    if (existing) {
      await prisma.userGrammarBookmark.delete({
        where: {
          userId_lessonId: { userId, lessonId },
        },
      });
      return { bookmarked: false };
    } else {
      await prisma.userGrammarBookmark.create({
        data: {
          userId,
          lessonId,
        },
      });
      return { bookmarked: true };
    }
  } catch (error) {
    logger.error("Failed to toggle lesson bookmark", { userId, lessonIdOrSlug, error });
    throw error;
  }
}

export async function setLessonProgress(
  userId: number,
  lessonIdOrSlug: number | string,
  isCompleted = true
) {
  try {
    let lessonId: number;
    if (typeof lessonIdOrSlug === "string") {
      const lesson = await prisma.grammarLesson.findUnique({
        where: { slug: lessonIdOrSlug },
        select: { id: true },
      });
      if (!lesson) throw new Error("Lesson not found");
      lessonId = lesson.id;
    } else {
      lessonId = lessonIdOrSlug;
    }

    const progress = await prisma.userGrammarProgress.upsert({
      where: {
        userId_lessonId: { userId, lessonId },
      },
      create: {
        userId,
        lessonId,
        isCompleted,
        isVisited: true,
        completedAt: isCompleted ? new Date() : null,
      },
      update: {
        isCompleted,
        isVisited: true,
        completedAt: isCompleted ? new Date() : null,
      },
    });

    return progress;
  } catch (error) {
    logger.error("Failed to update user grammar progress", { userId, lessonIdOrSlug, error });
    throw error;
  }
}

// ==========================================
// Admin Queries: Categories
// ==========================================

export async function getAdminCategories(_sectionId?: number) {
  try {
    const categories = await prisma.grammarCategory.findMany({
      orderBy: { order: "asc" },
      include: {
        _count: {
          select: { lessons: true },
        },
      },
    });
    return categories;
  } catch (error) {
    logger.error("Failed to fetch admin grammar categories", { error });
    throw error;
  }
}

export async function getAdminCategoryById(id: number) {
  try {
    const category = await prisma.grammarCategory.findUnique({
      where: { id },
      include: {
        lessons: {
          orderBy: { order: "asc" },
        },
      },
    });
    return category;
  } catch (error) {
    logger.error("Failed to fetch admin grammar category by id", { id, error });
    throw error;
  }
}

export async function createGrammarCategory(data: GrammarCategoryInput) {
  try {
    const category = await prisma.grammarCategory.create({
      data: {
        slug: data.slug,
        name: data.name,
        nameBn: data.nameBn,
        color: data.color || "#F26419",
        desc: data.desc || "",
        topics: data.topics || "",
        icon: data.icon || "",
        order: data.order ?? 0,
        isPublished: data.isPublished ?? true,
      },
    });
    return category;
  } catch (error) {
    logger.error("Failed to create grammar category", { data, error });
    throw error;
  }
}

export async function updateGrammarCategory(id: number, data: GrammarCategoryUpdateInput) {
  try {
    const category = await prisma.grammarCategory.update({
      where: { id },
      data: {
        ...(data.slug && { slug: data.slug }),
        ...(data.name && { name: data.name }),
        ...(data.nameBn && { nameBn: data.nameBn }),
        ...(data.color !== undefined && { color: data.color }),
        ...(data.desc !== undefined && { desc: data.desc }),
        ...(data.topics !== undefined && { topics: data.topics }),
        ...(data.icon !== undefined && { icon: data.icon }),
        ...(data.order !== undefined && { order: data.order }),
        ...(data.isPublished !== undefined && { isPublished: data.isPublished }),
      },
    });
    return category;
  } catch (error) {
    logger.error("Failed to update grammar category", { id, data, error });
    throw error;
  }
}

export async function deleteGrammarCategory(id: number) {
  try {
    await prisma.grammarCategory.delete({
      where: { id },
    });
    return { success: true };
  } catch (error) {
    logger.error("Failed to delete grammar category", { id, error });
    throw error;
  }
}

// ==========================================
// Admin Queries: Lessons
// ==========================================

export async function getAdminLessons(params: {
  page?: number;
  limit?: number;
  search?: string;
  categoryId?: number;
  level?: string;
  isPublished?: boolean;
}) {
  try {
    const page = Math.max(1, params.page || 1);
    const limit = Math.min(100, Math.max(1, params.limit || 20));
    const skip = (page - 1) * limit;

    const where: Prisma.GrammarLessonWhereInput = {};

    if (params.search) {
      const q = params.search.trim();
      where.OR = [
        { title: { contains: q, mode: "insensitive" } },
        { titleBn: { contains: q, mode: "insensitive" } },
        { slug: { contains: q, mode: "insensitive" } },
      ];
    }

    if (params.categoryId) {
      where.categoryId = params.categoryId;
    }

    if (params.level && params.level !== "ALL") {
      where.level = params.level;
    }

    if (params.isPublished !== undefined) {
      where.isPublished = params.isPublished;
    }

    const [total, lessons] = await Promise.all([
      prisma.grammarLesson.count({ where }),
      prisma.grammarLesson.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ categoryId: "asc" }, { order: "asc" }],
        include: {
          category: {
            select: {
              id: true,
              slug: true,
              name: true,
              nameBn: true,
              color: true,
            },
          },
        },
      }),
    ]);

    return {
      lessons,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  } catch (error) {
    logger.error("Failed to fetch admin grammar lessons", { params, error });
    throw error;
  }
}

export async function getAdminLessonById(id: number) {
  try {
    const lesson = await prisma.grammarLesson.findUnique({
      where: { id },
      include: {
        category: true,
      },
    });
    return lesson;
  } catch (error) {
    logger.error("Failed to fetch admin grammar lesson by id", { id, error });
    throw error;
  }
}

export async function createGrammarLesson(data: GrammarLessonInput, adminUserId?: number) {
  try {
    const lesson = await prisma.grammarLesson.create({
      data: {
        slug: data.slug,
        categoryId: data.categoryId,
        title: data.title,
        titleBn: data.titleBn,
        level: data.level || "A1",
        mins: data.mins || 4,
        order: data.order ?? 0,
        isPublished: data.isPublished ?? true,
        whenUse: (data.whenUse || []) as any,
        patterns: (data.patterns || []) as any,
        speaking: (data.speaking || []) as any,
        mistakes: (data.mistakes || []) as any,
        quiz: (data.quiz || []) as any,
        addedByUserId: adminUserId,
      },
      include: {
        category: true,
      },
    });
    return lesson;
  } catch (error) {
    logger.error("Failed to create grammar lesson", { data, error });
    throw error;
  }
}

export async function updateGrammarLesson(id: number, data: GrammarLessonUpdateInput) {
  try {
    const lesson = await prisma.grammarLesson.update({
      where: { id },
      data: {
        ...(data.slug && { slug: data.slug }),
        ...(data.categoryId && { categoryId: data.categoryId }),
        ...(data.title && { title: data.title }),
        ...(data.titleBn && { titleBn: data.titleBn }),
        ...(data.level && { level: data.level }),
        ...(data.mins !== undefined && { mins: data.mins }),
        ...(data.order !== undefined && { order: data.order }),
        ...(data.isPublished !== undefined && { isPublished: data.isPublished }),
        ...(data.whenUse !== undefined && { whenUse: data.whenUse as any }),
        ...(data.patterns !== undefined && { patterns: data.patterns as any }),
        ...(data.speaking !== undefined && { speaking: data.speaking as any }),
        ...(data.mistakes !== undefined && { mistakes: data.mistakes as any }),
        ...(data.quiz !== undefined && { quiz: data.quiz as any }),
      },
      include: {
        category: true,
      },
    });
    return lesson;
  } catch (error) {
    logger.error("Failed to update grammar lesson", { id, data, error });
    throw error;
  }
}

export async function deleteGrammarLesson(id: number) {
  try {
    await prisma.grammarLesson.delete({
      where: { id },
    });
    return { success: true };
  } catch (error) {
    logger.error("Failed to delete grammar lesson", { id, error });
    throw error;
  }
}

export async function bulkUpdateGrammarLessons(data: BulkGrammarRuleUpdateInput) {
  try {
    const updateData: Prisma.GrammarLessonUncheckedUpdateManyInput = {};
    if (data.isPublished !== undefined) updateData.isPublished = data.isPublished;
    if (data.categoryId !== undefined) updateData.categoryId = data.categoryId;

    const res = await prisma.grammarLesson.updateMany({
      where: { id: { in: data.ids } },
      data: updateData,
    });
    return res;
  } catch (error) {
    logger.error("Failed to bulk update grammar lessons", { data, error });
    throw error;
  }
}

// Backward compatibility aliases
export const getAdminGrammarRules = getAdminLessons;
export const getAdminGrammarRuleById = getAdminLessonById;
export const createGrammarRule = createGrammarLesson;
export const updateGrammarRule = updateGrammarLesson;
export const deleteGrammarRule = deleteGrammarLesson;
export const bulkUpdateGrammarRules = bulkUpdateGrammarLessons;

export const getAdminGrammarCategories = getAdminCategories;
export const getAdminGrammarCategoryById = getAdminCategoryById;
export const getGrammarSections = async () => {
  const categories = await getGrammarCategories();
  if (!categories.length) return [];
  return [
    {
      id: 1,
      slug: "grammar",
      titleEn: "Grammar",
      titleBn: "গ্রামার",
      categories: categories.map((c) => ({
        id: c.id,
        slug: c.slug,
        titleEn: c.name,
        titleBn: c.nameBn,
      })),
    },
  ];
};
export const getGrammarSectionBySlug = async (_slug?: string) => null;
export const getGrammarRuleBySlug = getGrammarLessonBySlug;
export const getGrammarRulesByContributor = async (_userId?: number) => [];
export const updateUserRuleProgress = async (
  userId: number,
  lessonId: number,
  isCompleted: boolean,
  _isVisited = true
) => setLessonProgress(userId, lessonId, isCompleted);

export interface UserGrammarRuleCardItem {
  id: number;
  slug: string;
  titleEn: string;
  titleBn: string;
  shortDescriptionEn: string;
  shortDescriptionBn: string;
  difficulty: string;
  estimatedMinutes: number;
  categorySlug: string;
  categoryTitleEn: string;
  categoryTitleBn: string;
  sectionSlug: string;
  sectionTitleEn: string;
  sectionTitleBn: string;
  isCompleted?: boolean;
  isBookmarked?: boolean;
  bookmarkedAt?: string;
  completedAt?: string;
}

export async function getUserGrammarRulesOverview(userId: number) {
  try {
    const [progressList, bookmarkList] = await Promise.all([
      prisma.userGrammarProgress.findMany({
        where: { userId, isCompleted: true },
        include: {
          lesson: {
            include: { category: true },
          },
        },
      }),
      prisma.userGrammarBookmark.findMany({
        where: { userId },
        include: {
          lesson: {
            include: { category: true },
          },
        },
      }),
    ]);

    const mapItem = (
      l: any,
      isCompleted = false,
      completedAt?: Date | null,
      bookmarkedAt?: Date | null
    ): UserGrammarRuleCardItem => ({
      id: l.id,
      slug: l.slug,
      titleEn: l.title,
      titleBn: l.titleBn,
      shortDescriptionEn: l.title,
      shortDescriptionBn: l.titleBn,
      difficulty: l.level,
      estimatedMinutes: l.mins,
      categorySlug: l.category?.slug || "",
      categoryTitleEn: l.category?.name || "",
      categoryTitleBn: l.category?.nameBn || "",
      sectionSlug: "",
      sectionTitleEn: "",
      sectionTitleBn: "",
      isCompleted,
      completedAt: completedAt?.toISOString(),
      bookmarkedAt: bookmarkedAt?.toISOString(),
    });

    return {
      learned: progressList.map((p) => mapItem(p.lesson, true, p.completedAt)),
      bookmarked: bookmarkList.map((b) => mapItem(b.lesson, false, null, b.bookmarkedAt)),
      counts: {
        learned: progressList.length,
        bookmarked: bookmarkList.length,
      },
    };
  } catch (error) {
    logger.error("Failed to fetch user grammar rules overview", { userId, error });
    return { learned: [], bookmarked: [], counts: { learned: 0, bookmarked: 0 } };
  }
}

export async function getGrammarRulesBySlugs(
  completedSlugs: string[],
  bookmarkedSlugs: string[]
) {
  try {
    const allSlugs = Array.from(new Set([...completedSlugs, ...bookmarkedSlugs]));
    if (allSlugs.length === 0) {
      return { learned: [], bookmarked: [] };
    }

    const lessons = await prisma.grammarLesson.findMany({
      where: { slug: { in: allSlugs } },
      include: { category: true },
    });

    const lessonMap = new Map(lessons.map((l) => [l.slug, l]));

    const mapItem = (slug: string, isCompleted: boolean): UserGrammarRuleCardItem | null => {
      const l = lessonMap.get(slug);
      if (!l) return null;
      return {
        id: l.id,
        slug: l.slug,
        titleEn: l.title,
        titleBn: l.titleBn,
        shortDescriptionEn: l.title,
        shortDescriptionBn: l.titleBn,
        difficulty: l.level,
        estimatedMinutes: l.mins,
        categorySlug: l.category?.slug || "",
        categoryTitleEn: l.category?.name || "",
        categoryTitleBn: l.category?.nameBn || "",
        sectionSlug: "",
        sectionTitleEn: "",
        sectionTitleBn: "",
        isCompleted,
      };
    };

    return {
      learned: completedSlugs.map((s) => mapItem(s, true)).filter(Boolean) as UserGrammarRuleCardItem[],
      bookmarked: bookmarkedSlugs.map((s) => mapItem(s, false)).filter(Boolean) as UserGrammarRuleCardItem[],
    };
  } catch (error) {
    logger.error("Failed to fetch grammar rules by slugs", { error });
    return { learned: [], bookmarked: [] };
  }
}


