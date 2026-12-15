import { NextRequest, NextResponse } from "next/server";
import { getApiSessionUser, unauthorizedResponse } from "@/lib/api-auth";
import { toggleConversationLearned } from "@/services/conversation.service";
import logger from "@/utils/logger";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const user = await getApiSessionUser();
    if (!user) return unauthorizedResponse();

    const { slug } = await context.params;
    const body = await request.json().catch(() => ({}));
    const explicitState =
      body.isLearned !== undefined ? Boolean(body.isLearned) : undefined;

    const result = await toggleConversationLearned(user.id, slug, explicitState);

    return NextResponse.json({
      success: true,
      ...result,
    });
  } catch (error) {
    logger.error("Error in POST /api/v1/conversations/[slug]/learned", { error });
    return NextResponse.json(
      { success: false, message: "Failed to update learned status" },
      { status: 500 }
    );
  }
}
