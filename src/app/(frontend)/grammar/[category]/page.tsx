import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import {
  getGrammarCategoryWithLessons,
  getGrammarLessonWithContext,
} from "@/services/grammar.service";
import { GrammarCategoryView } from "@/components/grammar/grammar-category-view";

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
  if (lessonData && lessonData.category) {
    const { lesson, category } = lessonData;
    return {
      title: `${lesson.title} (${lesson.bn}) - Level ${lesson.level} Grammar | Zero English`,
      description: `Master ${lesson.title} (${lesson.bn}) with clear sentence patterns, speaking frames, common mistakes, and interactive quiz.`,
      alternates: {
        canonical: `/grammar/${category.id}/${lesson.id}`,
      },
    };
  }

  return {
    title: "Grammar Category Not Found",
  };
}

export default async function GrammarCategoryOrLessonPage({
  params,
}: PageProps) {
  const { category: slug } = await params;

  // 1. If it matches a category slug (e.g. 'tenses', 'questions', 'modals'), render the category
  const catData = await getGrammarCategoryWithLessons(slug);
  if (catData) {
    return (
      <GrammarCategoryView
        category={catData.category}
        lessons={catData.lessons}
      />
    );
  }

  // 2. If it matches a single-level lesson slug (e.g. '/grammar/present-simple'),
  // redirect directly to the nested route '/grammar/[category]/[lesson]' (e.g. '/grammar/tenses/present-simple')
  const lessonData = await getGrammarLessonWithContext(slug);
  if (lessonData && lessonData.category) {
    redirect(`/grammar/${lessonData.category.id}/${lessonData.lesson.id}`);
  }

  notFound();
}
