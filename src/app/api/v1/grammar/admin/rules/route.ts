import { NextResponse, NextRequest } from "next/server";
import { getApiSessionUser, requireAdmin, unauthorizedResponse } from "@/lib/api-auth";
import { getAdminLessons, createGrammarLesson } from "@/services/grammar.service";
import { grammarLessonSchema } from "@/utils/validation/zod";
import logger from "@/utils/logger";

export async function GET(request: NextRequest) {
  const forbidden = await requireAdmin();
  if (forbidden) return forbidden;

  try {
    const searchParams = request.nextUrl.searchParams;
    const categoryIdParam = searchParams.get("categoryId");
    const level = searchParams.get("level") || searchParams.get("difficulty") || undefined;
    const search = searchParams.get("search") || undefined;
    const isPublishedParam = searchParams.get("isPublished");
    const isPublished = isPublishedParam !== null ? isPublishedParam === "true" : undefined;
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "20", 10);

    const categoryId = categoryIdParam ? parseInt(categoryIdParam, 10) : undefined;

    const result = await getAdminLessons({
      categoryId,
      level,
      isPublished,
      search,
      page,
      limit,
    });

    return NextResponse.json({ success: true, ...result, rules: result.lessons });
  } catch (error) {
    logger.error("Error in GET /api/v1/grammar/admin/rules", { error });
    return NextResponse.json(
      { success: false, message: "Failed to fetch rules" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const forbidden = await requireAdmin();
  if (forbidden) return forbidden;

  try {
    const user = await getApiSessionUser();
    if (!user) return unauthorizedResponse();

    const body = await request.json();
    const validated = grammarLessonSchema.parse(body);
    const lesson = await createGrammarLesson(validated, user.id);

    return NextResponse.json({ success: true, data: lesson }, { status: 201 });
  } catch (error: any) {
    logger.error("Error in POST /api/v1/grammar/admin/rules", { error });
    return NextResponse.json(
      { success: false, message: error.message || "Failed to create rule" },
      { status: 400 }
    );
  }
}
