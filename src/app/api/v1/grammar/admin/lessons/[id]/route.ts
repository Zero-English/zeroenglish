import { NextResponse, NextRequest } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import {
  getAdminLessonById,
  updateGrammarLesson,
  deleteGrammarLesson,
} from "@/services/grammar.service";
import { grammarLessonUpdateSchema } from "@/utils/validation/zod";
import logger from "@/utils/logger";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const forbidden = await requireAdmin();
  if (forbidden) return forbidden;

  try {
    const { id } = await params;
    const lessonId = parseInt(id, 10);
    if (isNaN(lessonId)) {
      return NextResponse.json({ success: false, message: "Invalid ID" }, { status: 400 });
    }

    const lesson = await getAdminLessonById(lessonId);
    if (!lesson) {
      return NextResponse.json({ success: false, message: "Lesson not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: lesson });
  } catch (error: any) {
    logger.error("Error in GET /api/v1/grammar/admin/lessons/[id]", { error });
    return NextResponse.json(
      { success: false, message: error.message || "Failed to fetch lesson" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const forbidden = await requireAdmin();
  if (forbidden) return forbidden;

  try {
    const { id } = await params;
    const lessonId = parseInt(id, 10);
    if (isNaN(lessonId)) {
      return NextResponse.json({ success: false, message: "Invalid ID" }, { status: 400 });
    }

    const body = await request.json();
    const validated = grammarLessonUpdateSchema.parse(body);
    const updated = await updateGrammarLesson(lessonId, validated);

    return NextResponse.json({ success: true, data: updated });
  } catch (error: any) {
    logger.error("Error in PATCH /api/v1/grammar/admin/lessons/[id]", { error });
    return NextResponse.json(
      { success: false, message: error.message || "Failed to update lesson" },
      { status: 400 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const forbidden = await requireAdmin();
  if (forbidden) return forbidden;

  try {
    const { id } = await params;
    const lessonId = parseInt(id, 10);
    if (isNaN(lessonId)) {
      return NextResponse.json({ success: false, message: "Invalid ID" }, { status: 400 });
    }

    await deleteGrammarLesson(lessonId);
    return NextResponse.json({ success: true, message: "Lesson deleted successfully" });
  } catch (error: any) {
    logger.error("Error in DELETE /api/v1/grammar/admin/lessons/[id]", { error });
    return NextResponse.json(
      { success: false, message: error.message || "Failed to delete lesson" },
      { status: 500 }
    );
  }
}
