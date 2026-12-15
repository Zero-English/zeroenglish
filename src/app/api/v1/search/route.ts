import { NextRequest, NextResponse } from "next/server";
import prisma, { withPrismaRetry } from "@/utils/prisma";
import logger from "@/utils/logger";

export interface UniversalSearchItem {
  id: string;
  title: string;
  subtitle: string;
  href: string;
}

const QUIZ_MODES: Array<{ title: string; subtitle: string; href: string; keywords: string }> = [
  {
    title: "Daily Practice Quiz",
    subtitle: "দৈনিক অনুশীলন · Vocabulary & Grammar",
    href: "/quiz/daily",
    keywords: "daily practice quiz দৈনিক অনুশীলন",
  },
  {
    title: "Quick Quiz",
    subtitle: "কুইক কুইজ · Fast practice",
    href: "/quiz/quick",
    keywords: "quick quiz কুইক কুইজ",
  },
  {
    title: "Vocabulary Quiz",
    subtitle: "শব্দভাণ্ডার কুইজ · Test your words",
    href: "/quiz/vocabulary",
    keywords: "vocabulary words quiz শব্দভাণ্ডার কুইজ",
  },
  {
    title: "Grammar Quiz",
    subtitle: "গ্রামার কুইজ · Test grammar rules",
    href: "/quiz/grammar",
    keywords: "grammar quiz গ্রামার কুইজ",
  },
  {
    title: "Class Quiz",
    subtitle: "ক্লাস কুইজ · By class level",
    href: "/quiz/class",
    keywords: "class quiz ক্লাস কুইজ",
  },
  {
    title: "Scheduled Exams",
    subtitle: "নির্ধারিত পরীক্ষা · Weekly & practice exams",
    href: "/quiz/exam",
    keywords: "exam scheduled weekly test পরীক্ষা",
  },
];

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q")?.trim() ?? "";

  if (!q) {
    return NextResponse.json({
      success: true,
      data: {
        vocabulary: [],
        grammar: [],
        conversations: [],
        written: [],
        quiz: [],
      },
    });
  }

  try {
    const lower = q.toLowerCase();

    const [wordsRes, grammarRes, convRes, writtenRes, examsRes] = await Promise.allSettled([
      withPrismaRetry(() =>
        prisma.word.findMany({
          where: {
            isPending: false,
            OR: [
              { word: { contains: q, mode: "insensitive" } },
              { definitionEn: { contains: q, mode: "insensitive" } },
              { definitionBn: { contains: q, mode: "insensitive" } },
            ],
          },
          select: { id: true, word: true, meaningBn: true, definitionEn: true, level: true },
          take: 8,
          orderBy: { word: "asc" },
        })
      ),
      withPrismaRetry(() =>
        prisma.grammarLesson.findMany({
          where: {
            isPublished: true,
            OR: [
              { title: { contains: q, mode: "insensitive" } },
              { titleBn: { contains: q, mode: "insensitive" } },
              { slug: { contains: q, mode: "insensitive" } },
            ],
          },
          select: {
            id: true,
            slug: true,
            title: true,
            titleBn: true,
            level: true,
            category: { select: { slug: true, name: true } },
          },
          take: 8,
          orderBy: { order: "asc" },
        })
      ),
      withPrismaRetry(() =>
        prisma.conversation.findMany({
          where: {
            OR: [
              { english: { contains: q, mode: "insensitive" } },
              { bangla: { contains: q, mode: "insensitive" } },
              { pronunciation: { contains: q, mode: "insensitive" } },
              { category: { contains: q, mode: "insensitive" } },
              { tags: { has: lower } },
            ],
          },
          select: { id: true, slug: true, english: true, bangla: true, category: true },
          take: 8,
          orderBy: { id: "asc" },
        })
      ),
      withPrismaRetry(() =>
        prisma.written.findMany({
          where: {
            published: true,
            OR: [
              { titleEn: { contains: q, mode: "insensitive" } },
              { titleBn: { contains: q, mode: "insensitive" } },
              { slug: { contains: q, mode: "insensitive" } },
            ],
          },
          select: {
            id: true,
            slug: true,
            titleEn: true,
            titleBn: true,
            writtenType: { select: { name: true } },
          },
          take: 8,
          orderBy: { createdAt: "desc" },
        })
      ),
      withPrismaRetry(() =>
        prisma.quizExam.findMany({
          where: {
            title: { contains: q, mode: "insensitive" },
          },
          select: { id: true, title: true },
          take: 4,
          orderBy: { createdAt: "desc" },
        })
      ),
    ]);

    const vocabulary: UniversalSearchItem[] =
      wordsRes.status === "fulfilled"
        ? wordsRes.value.map((w) => ({
            id: `word-${w.id}`,
            title: w.word,
            subtitle:
              (w.meaningBn.length > 0 ? w.meaningBn.slice(0, 2).join(", ") : w.definitionEn) +
              ` · ${w.level}`,
            href: `/vocabulary/${encodeURIComponent(w.word)}`,
          }))
        : [];

    const grammar: UniversalSearchItem[] =
      grammarRes.status === "fulfilled"
        ? grammarRes.value.map((g) => ({
            id: `grammar-${g.id}`,
            title: g.title,
            subtitle: `${g.titleBn} · ${g.category.name} (${g.level})`,
            href: `/grammar/${g.category.slug}/${g.slug}`,
          }))
        : [];

    const conversations: UniversalSearchItem[] =
      convRes.status === "fulfilled"
        ? convRes.value.map((c) => ({
            id: `conv-${c.id}`,
            title: c.english,
            subtitle: `${c.bangla} · ${c.category}`,
            href: `/conversations/categories/${c.slug}`,
          }))
        : [];

    const written: UniversalSearchItem[] =
      writtenRes.status === "fulfilled"
        ? writtenRes.value.map((w) => ({
            id: `written-${w.id}`,
            title: w.titleEn,
            subtitle: `${w.titleBn} · ${w.writtenType.name}`,
            href: `/written/${w.slug}`,
          }))
        : [];

    const matchedModes: UniversalSearchItem[] = QUIZ_MODES.filter(
      (m) =>
        m.title.toLowerCase().includes(lower) ||
        m.subtitle.toLowerCase().includes(lower) ||
        m.keywords.toLowerCase().includes(lower)
    ).map((m) => ({
      id: `quiz-mode-${m.href}`,
      title: m.title,
      subtitle: m.subtitle,
      href: m.href,
    }));

    const matchedExams: UniversalSearchItem[] =
      examsRes.status === "fulfilled"
        ? examsRes.value.map((ex) => ({
            id: `quiz-exam-${ex.id}`,
            title: ex.title,
            subtitle: "Scheduled Exam",
            href: `/quiz/exam`,
          }))
        : [];

    const quiz = [...matchedModes, ...matchedExams].slice(0, 8);

    return NextResponse.json({
      success: true,
      data: {
        vocabulary,
        grammar,
        conversations,
        written,
        quiz,
      },
    });
  } catch (error) {
    logger.error("Error in GET /api/v1/search", { error });
    return NextResponse.json(
      { success: false, message: "Search failed" },
      { status: 500 }
    );
  }
}
