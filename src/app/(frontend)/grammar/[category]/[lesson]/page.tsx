import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getGrammarLessonWithContext } from "@/services/grammar.service";
import { GrammarLessonView } from "@/components/grammar/grammar-lesson-view";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ category: string; lesson: string }>;
};

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { lesson: lessonSlug } = await params;
  const lessonData = await getGrammarLessonWithContext(lessonSlug);

  if (!lessonData) {
    return {
      title: "Grammar Lesson Not Found",
    };
  }

  const { lesson } = lessonData;

  return {
    title: `${lesson.title} (${lesson.bn}) - Level ${lesson.level} Grammar | Zero English`,
    description: `Master ${lesson.title} (${lesson.bn}) with clear sentence patterns, speaking frames, common mistakes, and interactive quiz.`,
    alternates: {
      canonical: `/grammar/${lessonData.category.id}/${lesson.id}`,
    },
  };
}

export default async function GrammarCategoryLessonPage({ params }: PageProps) {
  const { category: catSlug, lesson: lessonSlug } = await params;

  const lessonData = await getGrammarLessonWithContext(lessonSlug);

  if (!lessonData || !lessonData.category) {
    notFound();
  }

  // If the lesson's category slug doesn't match the URL, 404
  if (lessonData.category.id.toLowerCase() !== catSlug.toLowerCase()) {
    notFound();
  }

  return (
    <GrammarLessonView
      lesson={lessonData.lesson}
      category={lessonData.category}
      nextLesson={lessonData.nextLesson}
    />
  );
}
