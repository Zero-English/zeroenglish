import { NextResponse, NextRequest } from "next/server";
import { getApiSessionUser, unauthorizedResponse } from "@/lib/api-auth";
import { toggleLessonBookmark } from "@/services/grammar.service";
import logger from "@/utils/logger";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const user = await getApiSessionUser();
    if (!user) return unauthorizedResponse();

    const { slug } = await params;
    const result = await toggleLessonBookmark(user.id, slug);

    return NextResponse.json({
      success: true,
      ...result,
    });
  } catch (error) {
    logger.error("Error in POST /api/v1/grammar/lessons/[slug]/bookmark", { error });
    return NextResponse.json(
      { success: false, message: "Failed to toggle bookmark" },
      { status: 500 }
    );
  }
}
