import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { getAllConversations, getConversationsFiltered } from "@/services/conversation.service";
import { conversationSchema } from "@/utils/validation/zod";
import prisma from "@/utils/prisma";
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

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const userId = session?.user?.id ? Number(session.user.id) : null;
    const role = session?.user?.role;

    if (!userId) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }
    if (role !== "admin" && role !== "contributor") {
      return NextResponse.json({ success: false, message: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const rawList = Array.isArray(body)
      ? body
      : Array.isArray(body?.conversations)
        ? body.conversations
        : [body];

    const items = z.array(conversationSchema).min(1).parse(rawList);

    const created = await prisma.$transaction(
      items.map((item) =>
        prisma.conversation.create({
          data: {
            category: item.category,
            slug: item.slug,
            level: item.level,
            tone: item.tone,
            tags: item.tags,
            english: item.english,
            bangla: item.bangla,
            pronunciation: item.pronunciation,
            replies: item.replies,
            usageNote: item.usageNote,
            avoidNote: item.avoidNote,
            isCommon: item.isCommon,
            isPending: true,
            addedByUserId: userId,
          },
        })
      )
    );

    return NextResponse.json(
      { success: true, data: created, count: created.length },
      { status: 201 }
    );
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to submit conversations";
    logger.error("Error in POST /api/v1/conversations", { error });
    return NextResponse.json({ success: false, message }, { status: 400 });
  }
}
