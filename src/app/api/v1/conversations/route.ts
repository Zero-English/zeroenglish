import { NextRequest, NextResponse } from "next/server";
import { getAllConversations, getConversationsFiltered } from "@/services/conversation.service";
import logger from "@/utils/logger";

export async function GET(request: NextRequest) {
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
    logger.error("Error in GET /api/v1/conversations", { error });
    return NextResponse.json(
      { success: false, message: "Failed to fetch conversations" },
      { status: 500 }
    );
  }
}
