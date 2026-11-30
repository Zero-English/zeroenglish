import { NextResponse, NextRequest } from "next/server";
import { requireAdmin } from "@/lib/api-auth";
import { syncGrammarFromStore } from "@/services/grammar.service";
import logger from "@/utils/logger";

export async function POST(_request: NextRequest) {
  const forbidden = await requireAdmin();
  if (forbidden) return forbidden;

  try {
    const result = await syncGrammarFromStore();
    return NextResponse.json({
      success: true,
      message: `Successfully synchronized ${result.categoriesCount} categories and ${result.lessonsCount} lessons from store.`,
      data: result,
    });
  } catch (error: any) {
    logger.error("Error in POST /api/v1/grammar/admin/seed", { error });
    return NextResponse.json(
      { success: false, message: error.message || "Failed to sync grammar data" },
      { status: 500 }
    );
  }
}
