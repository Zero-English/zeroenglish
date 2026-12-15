import { NextRequest, NextResponse } from "next/server";
import { getApiSessionUser } from "@/lib/api-auth";
import {
  getConversationBySlug,
  getUserConversationState,
} from "@/services/conversation.service";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const user = await getApiSessionUser();
  if (!user) {
    return NextResponse.json({
      success: true,
      isBookmarked: false,
      isLearned: false,
    });
  }

  const { slug } = await context.params;
  const item = await getConversationBySlug(slug);
  if (!item) {
    return NextResponse.json(
      { success: false, message: "Phrase not found" },
      { status: 404 }
    );
  }

  const state = await getUserConversationState(user.id, item.id);
  return NextResponse.json({
    success: true,
    ...state,
  });
}
