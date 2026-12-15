import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/api-auth";
import { importConversations } from "@/services/conversation.service";
import { conversationSchema } from "@/utils/validation/zod";
import logger from "@/utils/logger";

const importBodySchema = z.union([
  z.array(conversationSchema).min(1, "JSON must contain at least one phrase"),
  z.object({
    conversations: z.array(conversationSchema).min(1, "JSON must contain at least one phrase"),
  }),
]);

export async function POST(request: NextRequest) {
  const forbidden = await requireAdmin();
  if (forbidden) return forbidden;

  try {
    const body = await request.json();
    const parsed = importBodySchema.parse(body);
    const items = Array.isArray(parsed) ? parsed : parsed.conversations;

    const result = await importConversations(items);
    return NextResponse.json({
      success: true,
      insertedCount: result.insertedCount,
      data: result.data,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to import JSON";
    logger.error("Error in POST /api/v1/conversations/admin/import", { error });
    return NextResponse.json({ success: false, message }, { status: 400 });
  }
}
