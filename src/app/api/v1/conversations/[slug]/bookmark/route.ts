import { NextRequest, NextResponse } from "next/server";
import { getApiSessionUser, unauthorizedResponse } from "@/lib/api-auth";
import { toggleConversationBookmark } from "@/services/conversation.service";
import logger from "@/utils/logger";

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const user = await getApiSessionUser();
    if (!user) return unauthorizedResponse();

    const { slug } = await context.params;
    const result = await toggleConversationBookmark(user.id, slug);

    return NextResponse.json({
      success: true,
      ...result,
    });
  } catch (error) {
    logger.error("Error in POST /api/v1/conversations/[slug]/bookmark", { error });
    return NextResponse.json(
      { success: false, message: "Failed to toggle bookmark" },
      { status: 500 }
    );
  }
}
