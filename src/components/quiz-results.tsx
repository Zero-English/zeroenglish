"use client";

import { useState } from "react";
import Link from "next/link";
import { History, BookOpenCheck, Languages, ArrowLeft, LayoutGrid } from "lucide-react";
import { useT } from "@/components/language-provider";
import { CombinedExamResultsPanel } from "@/components/vocabulary-exam-results-panel";
import { QuizPracticeResultsPanel } from "@/components/quiz-practice-results-panel";
import { cn } from "@/lib/utils";

const CARD =
  "rounded-[20px] border border-border/60 bg-card shadow-[0_1px_2px_rgba(16,24,40,0.04)]";

type ActiveTab = "all" | "vocab" | "grammar";

export function CombinedExamResults() {
  const t = useT();
  const [tab, setTab] = useState<ActiveTab>("all");

  return (
    <div className="mx-auto w-full max-w-[480px] md:max-w-[920px] lg:max-w-[1080px] px-4 md:px-9 lg:px-11 pt-2 pb-4">
      <div className="space-y-4">
        {/* Segmented Control */}
        <div className="grid grid-cols-3 gap-0.5 rounded-[11px] bg-muted p-0.5 border border-border/50">
          <button
            type="button"
            onClick={() => setTab("all")}
            className={cn(
              "inline-flex items-center justify-center gap-1.5 min-h-[36px] px-3 rounded-[9px] text-[13px] font-medium transition-all cursor-pointer",
              tab === "all"
                ? "bg-card text-foreground font-semibold shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <LayoutGrid className="size-3.5" />
            {t("সব ফলাফল", "All")}
          </button>
          <button
            type="button"
            onClick={() => setTab("vocab")}
            className={cn(
              "inline-flex items-center justify-center gap-1.5 min-h-[36px] px-3 rounded-[9px] text-[13px] font-medium transition-all cursor-pointer",
              tab === "vocab"
                ? "bg-card text-foreground font-semibold shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Languages className="size-3.5" />
            {t("শব্দ কুইজ", "Vocabulary")}
          </button>
          <button
            type="button"
            onClick={() => setTab("grammar")}
            className={cn(
              "inline-flex items-center justify-center gap-1.5 min-h-[36px] px-3 rounded-[9px] text-[13px] font-medium transition-all cursor-pointer",
              tab === "grammar"
                ? "bg-card text-foreground font-semibold shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <BookOpenCheck className="size-3.5" />
            {t("গ্রামার ও শ্রেণি", "Grammar")}
          </button>
        </div>

        {/* Content sections */}
        <div className="space-y-6">
          {(tab === "all" || tab === "vocab") && (
            <div className="space-y-3">
              {tab === "all" && (
                <div className="flex items-center gap-2 px-1">
                  <div className="size-7 rounded-[8px] bg-white text-[#242423] shadow-2xs dark:bg-white/10 dark:text-[#f3f3f2] flex items-center justify-center">
                    <Languages className="size-3.5" />
                  </div>
                  <h2 className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                    {t("শব্দভাণ্ডার কুইজের ফলাফল", "Vocabulary Quiz History")}
                  </h2>
                </div>
              )}
              <div className={cn(CARD, "p-5 sm:p-7")}>
                <CombinedExamResultsPanel />
              </div>
            </div>
          )}

          {(tab === "all" || tab === "grammar") && (
            <div className="space-y-3">
              {tab === "all" && (
                <div className="flex items-center gap-2 px-1">
                  <div className="size-7 rounded-[8px] bg-white text-[#242423] shadow-2xs dark:bg-white/10 dark:text-[#f3f3f2] flex items-center justify-center">
                    <BookOpenCheck className="size-3.5" />
                  </div>
                  <h2 className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                    {t("গ্রামার ও শ্রেণি কুইজের ফলাফল", "Grammar & Class Quiz History")}
                  </h2>
                </div>
              )}
              <div className={cn(CARD, "p-5 sm:p-7")}>
                <QuizPracticeResultsPanel />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
