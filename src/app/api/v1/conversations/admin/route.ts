import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import {
  createConversation,
  getAllConversations,
  getConversationsFiltered,
} from "@/services/conversation.service";
import { conversationSchema } from "@/utils/validation/zod";
import logger from "@/utils/logger";

export async function GET(request: NextRequest) {
  const forbidden = await requireAdmin();
  if (forbidden) return forbidden;

  try {
    const sp = request.nextUrl.searchParams;
    const category = sp.get("category") || undefined;
    const level = sp.get("level") || undefined;
    const tone = sp.get("tone") || undefined;
    const search = sp.get("search") || undefined;
    const isCommonParam = sp.get("isCommon");
    const isCommon =
      isCommonParam === "true" ? true : isCommonParam === "false" ? false : undefined;

    const hasFilters = Boolean(category || level || tone || search || isCommon !== undefined);
    const data = hasFilters
      ? await getConversationsFiltered({ category, level, tone, isCommon, search })
      : await getAllConversations();

    return NextResponse.json({ success: true, data });
  } catch (error) {
    logger.error("Error in GET /api/v1/conversations/admin", { error });
    return NextResponse.json(
      { success: false, message: "Failed to fetch conversations" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const forbidden = await requireAdmin();
  if (forbidden) return forbidden;

  try {
    const body = await request.json();
    const validated = conversationSchema.parse(body);
    const created = await createConversation(validated);
    return NextResponse.json({ success: true, data: created }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to create phrase";
    logger.error("Error in POST /api/v1/conversations/admin", { error });
    return NextResponse.json({ success: false, message }, { status: 400 });
  }
}
