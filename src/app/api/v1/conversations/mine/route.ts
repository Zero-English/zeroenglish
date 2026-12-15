import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/utils/prisma";
import logger from "@/utils/logger";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const userId = session?.user?.id ? Number(session.user.id) : null;
    if (!userId) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const sp = request.nextUrl.searchParams;
    const page = Math.max(1, Number(sp.get("page") ?? "1") || 1);
    const limit = Math.min(50, Math.max(1, Number(sp.get("limit") ?? "10") || 10));

    const [total, rows] = await Promise.all([
      prisma.conversation.count({ where: { addedByUserId: userId } }),
      prisma.conversation.findMany({
        where: { addedByUserId: userId },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return NextResponse.json({
      success: true,
      data: rows,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      page,
    });
  } catch (error) {
    logger.error("Error in GET /api/v1/conversations/mine", { error });
    return NextResponse.json(
      { success: false, message: "Failed to fetch your conversations" },
      { status: 500 }
    );
  }
}
