import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getGrammarCategoryWithLessons,
  getGrammarLessonWithContext,
} from "@/services/grammar.service";
import { GrammarCategoryView } from "@/components/grammar/grammar-category-view";
import { GrammarLessonView } from "@/components/grammar/grammar-lesson-view";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ category: string }>;
};

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { category: slug } = await params;

  const catData = await getGrammarCategoryWithLessons(slug);
  if (catData) {
    const { category: cat } = catData;
    return {
      title: `${cat.name} (${cat.bn}) - English Grammar | Zero English`,
      description: `${cat.desc} Learn ${cat.topics} with sentence patterns, rules, and quizzes.`,
      alternates: {
        canonical: `/grammar/${cat.id}`,
      },
    };
  }

  const lessonData = await getGrammarLessonWithContext(slug);
  if (lessonData) {
    const { lesson } = lessonData;
    return {
      title: `${lesson.title} (${lesson.bn}) - Level ${lesson.level} Grammar | Zero English`,
      description: `Master ${lesson.title} (${lesson.bn}) with clear sentence patterns, speaking frames, common mistakes, and interactive quiz.`,
      alternates: {
        canonical: `/grammar/${lesson.id}`,
      },
    };
  }

  return {
    title: "Grammar Lesson Not Found",
  };
}

export default async function GrammarCategoryOrLessonPage({
  params,
}: PageProps) {
  const { category: slug } = await params;

  // 1. Check if it matches a category slug (e.g. 'tenses', 'questions', 'modals')
  const catData = await getGrammarCategoryWithLessons(slug);
  if (catData) {
    return (
      <GrammarCategoryView
        category={catData.category}
        lessons={catData.lessons}
      />
    );
  }

  // 2. Check if it matches a direct lesson slug (e.g. 'present-simple', 'can-could')
  const lessonData = await getGrammarLessonWithContext(slug);
  if (lessonData && lessonData.category) {
    return (
      <GrammarLessonView
        lesson={lessonData.lesson}
        category={lessonData.category}
        nextLesson={lessonData.nextLesson}
      />
    );
  }

  notFound();
}
