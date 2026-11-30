import { NextResponse, NextRequest } from "next/server";
import { getGrammarLessonBySlug } from "@/services/grammar.service";
import logger from "@/utils/logger";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const lesson = await getGrammarLessonBySlug(slug);

    if (!lesson) {
      return NextResponse.json(
        { success: false, message: "Lesson not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: lesson,
    });
  } catch (error) {
    logger.error("Error in GET /api/v1/grammar/lessons/[slug]", { error });
    return NextResponse.json(
      { success: false, message: "Failed to fetch lesson" },
      { status: 500 }
    );
  }
}
