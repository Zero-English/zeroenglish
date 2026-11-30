import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api-auth";

export async function GET() {
  const forbidden = await requireAdmin();
  if (forbidden) return forbidden;
  return NextResponse.json({ success: true, data: [] });
}

export async function POST() {
  const forbidden = await requireAdmin();
  if (forbidden) return forbidden;
  return NextResponse.json(
    { success: false, message: "Sections have been removed in the updated architecture. Manage Categories and Lessons directly." },
    { status: 400 }
  );
}
