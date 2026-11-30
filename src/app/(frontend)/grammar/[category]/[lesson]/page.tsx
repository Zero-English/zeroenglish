import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getCategoryById,
  getLessonById,
  getNextLesson,
} from "@/lib/grammar-store";
import { GrammarLessonView } from "@/components/grammar/grammar-lesson-view";

type PageProps = {
  params: Promise<{ category: string; lesson: string }>;
};

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { lesson: lessonId } = await params;
  const lesson = getLessonById(lessonId);

  if (!lesson) {
    return {
      title: "Grammar Lesson Not Found",
    };
  }

  return {
    title: `${lesson.title} (${lesson.bn}) - Level ${lesson.level} Grammar | Zero English`,
    description: `Master ${lesson.title} (${lesson.bn}) with clear sentence patterns, speaking frames, common mistakes, and interactive quiz.`,
    alternates: {
      canonical: `/grammar/${lesson.id}`,
    },
  };
}

export default async function GrammarCategoryLessonPage({ params }: PageProps) {
  const { category: catId, lesson: lessonId } = await params;

  const lesson = getLessonById(lessonId);
  const category = getCategoryById(catId);

  if (!lesson || !category) {
    notFound();
  }

  const nextLesson = getNextLesson(lesson.id);

  return (
    <GrammarLessonView
      lesson={lesson}
      category={category}
      nextLesson={nextLesson}
    />
  );
}
