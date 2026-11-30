import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getCategoryById,
  getLessonById,
  getLessonsByCategory,
  getNextLesson,
} from "@/lib/grammar-store";
import { GrammarCategoryView } from "@/components/grammar/grammar-category-view";
import { GrammarLessonView } from "@/components/grammar/grammar-lesson-view";

type PageProps = {
  params: Promise<{ category: string }>;
};

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { category: slug } = await params;

  const cat = getCategoryById(slug);
  if (cat) {
    return {
      title: `${cat.name} (${cat.bn}) - English Grammar | Zero English`,
      description: `${cat.desc} Learn ${cat.topics} with sentence patterns, rules, and quizzes.`,
      alternates: {
        canonical: `/grammar/${cat.id}`,
      },
    };
  }

  const lesson = getLessonById(slug);
  if (lesson) {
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

  // 1. Check if it matches a category ID (e.g. 'tenses', 'questions', 'modals')
  const cat = getCategoryById(slug);
  if (cat) {
    const lessons = getLessonsByCategory(cat.id);
    return <GrammarCategoryView category={cat} lessons={lessons} />;
  }

  // 2. Check if it matches a direct lesson ID (e.g. 'present-simple', 'can-could')
  const lesson = getLessonById(slug);
  if (lesson) {
    const category = getCategoryById(lesson.cat);
    const nextLesson = getNextLesson(lesson.id);
    if (category) {
      return (
        <GrammarLessonView
          lesson={lesson}
          category={category}
          nextLesson={nextLesson}
        />
      );
    }
  }

  notFound();
}
