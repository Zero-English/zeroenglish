import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { duplicateConversation } from "@/services/conversation.service";
import logger from "@/utils/logger";

export async function POST(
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

    const copy = await duplicateConversation(id);
    return NextResponse.json({ success: true, data: copy }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to duplicate phrase";
    logger.error("Error in POST /api/v1/conversations/admin/[id]/duplicate", { error });
    return NextResponse.json({ success: false, message }, { status: 400 });
  }
}
