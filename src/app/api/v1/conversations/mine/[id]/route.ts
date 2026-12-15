import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { conversationUpdateSchema } from "@/utils/validation/zod";
import prisma from "@/utils/prisma";
import logger from "@/utils/logger";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    const userId = session?.user?.id ? Number(session.user.id) : null;
    if (!userId) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const itemId = Number(id);
    if (!Number.isFinite(itemId)) {
      return NextResponse.json({ success: false, message: "Invalid ID" }, { status: 400 });
    }

    const existing = await prisma.conversation.findUnique({ where: { id: itemId } });
    if (!existing || existing.addedByUserId !== userId) {
      return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
    }

    const body = await request.json();
    const parsed = conversationUpdateSchema.parse(body);

    const updated = await prisma.conversation.update({
      where: { id: itemId },
      data: {
        ...parsed,
        isPending: true,
      },
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to update";
    logger.error("Error in PUT /api/v1/conversations/mine/[id]", { error });
    return NextResponse.json({ success: false, message }, { status: 400 });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    const userId = session?.user?.id ? Number(session.user.id) : null;
    if (!userId) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const itemId = Number(id);
    if (!Number.isFinite(itemId)) {
      return NextResponse.json({ success: false, message: "Invalid ID" }, { status: 400 });
    }

    const existing = await prisma.conversation.findUnique({ where: { id: itemId } });
    if (!existing || existing.addedByUserId !== userId) {
      return NextResponse.json({ success: false, message: "Not found" }, { status: 404 });
    }

    await prisma.conversation.delete({ where: { id: itemId } });
    return NextResponse.json({ success: true });
  } catch (error) {
    logger.error("Error in DELETE /api/v1/conversations/mine/[id]", { error });
    return NextResponse.json({ success: false, message: "Failed to delete" }, { status: 500 });
  }
}
