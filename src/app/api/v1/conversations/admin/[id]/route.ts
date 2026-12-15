import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import {
  deleteConversation,
  getConversationById,
  updateConversation,
} from "@/services/conversation.service";
import { conversationUpdateSchema } from "@/utils/validation/zod";
import logger from "@/utils/logger";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const forbidden = await requireAdmin();
  if (forbidden) return forbidden;

  try {
    const { id: idStr } = await context.params;
    const id = parseInt(idStr, 10);
    if (Number.isNaN(id)) {
      return NextResponse.json({ success: false, message: "Invalid ID" }, { status: 400 });
    }

    const item = await getConversationById(id);
    if (!item) {
      return NextResponse.json({ success: false, message: "Phrase not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: item });
  } catch (error) {
    logger.error("Error in GET /api/v1/conversations/admin/[id]", { error });
    return NextResponse.json(
      { success: false, message: "Failed to fetch phrase" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const forbidden = await requireAdmin();
  if (forbidden) return forbidden;

  try {
    const { id: idStr } = await context.params;
    const id = parseInt(idStr, 10);
    if (Number.isNaN(id)) {
      return NextResponse.json({ success: false, message: "Invalid ID" }, { status: 400 });
    }

    const body = await request.json();
    const validated = conversationUpdateSchema.parse(body);
    const updated = await updateConversation(id, validated);
    return NextResponse.json({ success: true, data: updated });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to update phrase";
    logger.error("Error in PATCH /api/v1/conversations/admin/[id]", { error });
    return NextResponse.json({ success: false, message }, { status: 400 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const forbidden = await requireAdmin();
  if (forbidden) return forbidden;

  try {
    const { id: idStr } = await context.params;
    const id = parseInt(idStr, 10);
    if (Number.isNaN(id)) {
      return NextResponse.json({ success: false, message: "Invalid ID" }, { status: 400 });
    }

    await deleteConversation(id);
    return NextResponse.json({ success: true });
  } catch (error) {
    logger.error("Error in DELETE /api/v1/conversations/admin/[id]", { error });
    return NextResponse.json(
      { success: false, message: "Failed to delete phrase" },
      { status: 500 }
    );
  }
}
