import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";

export async function GET() {
  const forbidden = await requireAdmin();
  if (forbidden) return forbidden;
  return NextResponse.json({ success: false, message: "Section not found (sections deprecated)" }, { status: 404 });
}

export async function PATCH() {
  const forbidden = await requireAdmin();
  if (forbidden) return forbidden;
  return NextResponse.json({ success: false, message: "Sections deprecated" }, { status: 400 });
}

export async function DELETE() {
  const forbidden = await requireAdmin();
  if (forbidden) return forbidden;
  return NextResponse.json({ success: true, message: "Deleted" });
}
