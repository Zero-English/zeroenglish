import { NextResponse, NextRequest } from "next/server";
import { getApiSessionUser, unauthorizedResponse } from "@/lib/api-auth";
import { setLessonProgress } from "@/services/grammar.service";
import logger from "@/utils/logger";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const user = await getApiSessionUser();
    if (!user) return unauthorizedResponse();

    const { slug } = await params;
    const body = await request.json().catch(() => ({}));
    const isCompleted = body.isCompleted !== undefined ? Boolean(body.isCompleted) : true;

    const progress = await setLessonProgress(user.id, slug, isCompleted);

    return NextResponse.json({
      success: true,
      data: progress,
    });
  } catch (error) {
    logger.error("Error in POST /api/v1/grammar/lessons/[slug]/progress", { error });
    return NextResponse.json(
      { success: false, message: "Failed to update progress" },
      { status: 500 }
    );
  }
}
