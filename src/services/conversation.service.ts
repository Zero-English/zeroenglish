import prisma, { withPrismaRetry } from "@/utils/prisma";
import {
  categoryToSlug,
  type ConversationItem,
  type ConversationLevel,
  type ConversationTone,
} from "@/types/conversation";
import type { ConversationInput, ConversationUpdateInput } from "@/utils/validation/zod";

function mapRow(row: {
  id: number;
  category: string;
  slug: string;
  level: string;
  tone: string;
  tags: string[];
  english: string;
  bangla: string;
  pronunciation: string;
  replies: string[];
  usageNote: string;
  avoidNote: string;
  isCommon: boolean;
}): ConversationItem {
  return {
    id: row.id,
    category: row.category,
    slug: row.slug,
    level: row.level as ConversationLevel,
    tone: row.tone as ConversationTone,
    tags: row.tags,
    english: row.english,
    bangla: row.bangla,
    pronunciation: row.pronunciation,
    replies: row.replies,
    usageNote: row.usageNote,
    avoidNote: row.avoidNote,
    isCommon: row.isCommon,
  };
}

export async function getAllConversations(options?: {
  includePending?: boolean;
}): Promise<ConversationItem[]> {
  return withPrismaRetry(async () => {
    const rows = await prisma.conversation.findMany({
      where: options?.includePending ? undefined : { isPending: false },
      orderBy: { id: "asc" },
    });
    return rows.map(mapRow);
  });
}

export async function getConversationsFiltered(params?: {
  category?: string;
  level?: string;
  tone?: string;
  isCommon?: boolean;
  search?: string;
  includePending?: boolean;
}): Promise<ConversationItem[]> {
  return withPrismaRetry(async () => {
    const where: Record<string, unknown> = params?.includePending
      ? {}
      : { isPending: false };

    if (params?.category && params.category !== "__all__") {
      where.category = params.category;
    }
    if (params?.level) {
      where.level = params.level;
    }
    if (params?.tone) {
      where.tone = params.tone;
    }
    if (typeof params?.isCommon === "boolean") {
      where.isCommon = params.isCommon;
    }
    if (params?.search?.trim()) {
      const q = params.search.trim();
      where.OR = [
        { english: { contains: q, mode: "insensitive" } },
        { bangla: { contains: q, mode: "insensitive" } },
        { pronunciation: { contains: q, mode: "insensitive" } },
        { category: { contains: q, mode: "insensitive" } },
        { tags: { has: q.toLowerCase() } },
      ];
    }

    const rows = await prisma.conversation.findMany({
      where,
      orderBy: { id: "asc" },
    });

    return rows.map(mapRow);
  });
}

export async function getConversationById(id: number): Promise<ConversationItem | null> {
  return withPrismaRetry(async () => {
    const row = await prisma.conversation.findUnique({ where: { id } });
    return row ? mapRow(row) : null;
  });
}

export async function getConversationBySlug(slug: string): Promise<ConversationItem | null> {
  return withPrismaRetry(async () => {
    const row = await prisma.conversation.findUnique({ where: { slug } });
    return row ? mapRow(row) : null;
  });
}

export async function getConversationsByCategoryParam(categoryParam: string): Promise<{
  categoryName: string | null;
  items: ConversationItem[];
}> {
  const decoded = decodeURIComponent(categoryParam).trim();
  const lower = decoded.toLowerCase();

  if (lower === "common" || lower === "common-phrases") {
    const items = await getConversationsFiltered({ isCommon: true });
    return { categoryName: "Common Phrases", items };
  }

  const all = await getAllConversations();
  const matched = all.filter(
    (item) =>
      item.category.toLowerCase() === lower || categoryToSlug(item.category) === lower
  );

  if (matched.length === 0) {
    return { categoryName: null, items: [] };
  }

  return { categoryName: matched[0].category, items: matched };
}

export async function createConversation(data: ConversationInput): Promise<ConversationItem> {
  return withPrismaRetry(async () => {
    const row = await prisma.conversation.create({
      data: {
        category: data.category,
        slug: data.slug,
        level: data.level,
        tone: data.tone,
        tags: data.tags,
        english: data.english,
        bangla: data.bangla,
        pronunciation: data.pronunciation,
        replies: data.replies,
        usageNote: data.usageNote,
        avoidNote: data.avoidNote,
        isCommon: data.isCommon,
      },
    });
    return mapRow(row);
  });
}

export async function updateConversation(
  id: number,
  data: ConversationUpdateInput
): Promise<ConversationItem> {
  return withPrismaRetry(async () => {
    const row = await prisma.conversation.update({
      where: { id },
      data,
    });
    return mapRow(row);
  });
}

export async function deleteConversation(id: number): Promise<void> {
  await withPrismaRetry(async () => {
    await prisma.conversation.delete({ where: { id } });
  });
}

export async function duplicateConversation(id: number): Promise<ConversationItem> {
  return withPrismaRetry(async () => {
    const original = await prisma.conversation.findUnique({ where: { id } });
    if (!original) {
      throw new Error("Conversation phrase not found");
    }

    const base = `${original.slug}-copy`;
    let candidate = base;
    let counter = 2;
    while (await prisma.conversation.findUnique({ where: { slug: candidate } })) {
      candidate = `${base}-${counter}`;
      counter++;
    }

    const copy = await prisma.conversation.create({
      data: {
        category: original.category,
        slug: candidate,
        level: original.level,
        tone: original.tone,
        tags: original.tags,
        english: original.english,
        bangla: original.bangla,
        pronunciation: original.pronunciation,
        replies: original.replies,
        usageNote: original.usageNote,
        avoidNote: original.avoidNote,
        isCommon: original.isCommon,
      },
    });

    return mapRow(copy);
  });
}

export async function importConversations(items: ConversationInput[]): Promise<{
  insertedCount: number;
  data: ConversationItem[];
}> {
  return withPrismaRetry(async () => {
    const result = await prisma.conversation.createMany({
      data: items.map((item) => ({
        category: item.category,
        slug: item.slug,
        level: item.level,
        tone: item.tone,
        tags: item.tags,
        english: item.english,
        bangla: item.bangla,
        pronunciation: item.pronunciation,
        replies: item.replies,
        usageNote: item.usageNote,
        avoidNote: item.avoidNote,
        isCommon: item.isCommon,
      })),
      skipDuplicates: true,
    });

    const rows = await prisma.conversation.findMany({
      orderBy: { id: "asc" },
    });

    return {
      insertedCount: result.count,
      data: rows.map(mapRow),
    };
  });
}

export async function getUserConversationState(
  userId: number,
  conversationId: number
): Promise<{ isBookmarked: boolean; isLearned: boolean }> {
  return withPrismaRetry(async () => {
    const [bm, prog] = await Promise.all([
      prisma.userConversationBookmark.findUnique({
        where: { userId_conversationId: { userId, conversationId } },
      }),
      prisma.userConversationProgress.findUnique({
        where: { userId_conversationId: { userId, conversationId } },
      }),
    ]);

    return {
      isBookmarked: Boolean(bm),
      isLearned: Boolean(prog?.isLearned),
    };
  });
}

export async function toggleConversationBookmark(
  userId: number,
  slug: string
): Promise<{ isBookmarked: boolean }> {
  return withPrismaRetry(async () => {
    const conv = await prisma.conversation.findUnique({
      where: { slug },
      select: { id: true },
    });
    if (!conv) {
      throw new Error("Conversation phrase not found");
    }

    const existing = await prisma.userConversationBookmark.findUnique({
      where: { userId_conversationId: { userId, conversationId: conv.id } },
    });

    if (existing) {
      await prisma.userConversationBookmark.delete({
        where: { userId_conversationId: { userId, conversationId: conv.id } },
      });
      return { isBookmarked: false };
    }

    await prisma.userConversationBookmark.create({
      data: { userId, conversationId: conv.id },
    });
    return { isBookmarked: true };
  });
}

export async function toggleConversationLearned(
  userId: number,
  slug: string,
  explicitState?: boolean
): Promise<{ isLearned: boolean }> {
  return withPrismaRetry(async () => {
    const conv = await prisma.conversation.findUnique({
      where: { slug },
      select: { id: true },
    });
    if (!conv) {
      throw new Error("Conversation phrase not found");
    }

    const existing = await prisma.userConversationProgress.findUnique({
      where: { userId_conversationId: { userId, conversationId: conv.id } },
    });

    const nextLearned =
      explicitState !== undefined ? explicitState : !(existing?.isLearned ?? false);

    await prisma.userConversationProgress.upsert({
      where: { userId_conversationId: { userId, conversationId: conv.id } },
      create: {
        userId,
        conversationId: conv.id,
        isLearned: nextLearned,
        learnedAt: nextLearned ? new Date() : null,
      },
      update: {
        isLearned: nextLearned,
        learnedAt: nextLearned ? new Date() : null,
      },
    });

    return { isLearned: nextLearned };
  });
}
