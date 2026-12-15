"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Check } from "lucide-react";
import type { GrammarCategory, GrammarLesson } from "@/types/grammar";
import { cn } from "@/lib/utils";

function CategoryIconLg({ id }: { id: string }) {
  if (id === "tenses") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="#fff"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-[23px]"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3.5 2" />
      </svg>
    );
  }
  if (id === "questions") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="#fff"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-[23px]"
      >
        <path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5c-1.5 0-3-.4-4.2-1.1L3 20l1.1-5.3A8.5 8.5 0 1 1 21 11.5z" />
        <path d="M9.4 9.2a2.7 2.7 0 0 1 5.3.6c0 1.7-2.6 2.1-2.6 3.6" />
        <circle cx="12.1" cy="16.6" r=".4" fill="#fff" />
      </svg>
    );
  }
  if (id === "modals") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="#fff"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-[23px]"
      >
        <path d="M12 3l1.9 4.6L18.5 9l-4.6 1.4L12 15l-1.9-4.6L5.5 9l4.6-1.4L12 3z" />
        <path d="M18.5 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8.8-2z" />
      </svg>
    );
  }
  if (id === "structure") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="#fff"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-[23px]"
      >
        <path d="M4 6h16M4 12h10M4 18h13" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="#fff"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-[23px]"
    >
      <path d="M6 3v6a3 3 0 0 0 3 3h9" />
      <path d="M14 8l4 4-4 4" />
      <path d="M6 21v-4" />
    </svg>
  );
}

const CHIP_COLORS: Record<string, string> = {
  tenses: "#F26419",
  questions: "#2F80ED",
  modals: "#E0A100",
  structure: "#0F9D6E",
  conditionals: "#2B2721",
};

interface GrammarCategoryViewProps {
  category: GrammarCategory;
  lessons: GrammarLesson[];
}

export function GrammarCategoryView({
  category,
  lessons,
}: GrammarCategoryViewProps) {
  const [completed, setCompleted] = useState<Record<string, boolean>>({});

  useEffect(() => {
    try {
      const saved = localStorage.getItem("zero_grammar_completed");
      if (saved) {
        setCompleted(JSON.parse(saved));
      }
    } catch (e) {
      console.error("Failed to load grammar progress:", e);
    }
  }, []);

  const doneCount = lessons.filter((l) => completed[l.id]).length;

  return (
    <div className="min-h-dvh bg-[#F2F2F7] text-[#2B2721] transition-colors dark:bg-black dark:text-[#F5F1E8]">
      <div className="mx-auto w-full max-w-[480px] md:max-w-[920px] lg:max-w-[1080px] px-4 md:px-9 lg:px-11 py-4 sm:py-6 space-y-4">
        {/* Simple Back button matching prototype */}

        {/* Category Header matching prototype (.cat-head) */}
        <div className="pt-1">
          <div className="flex items-center gap-3">
            <span
              className="flex size-[42px] shrink-0 items-center justify-center rounded-[11px] text-white shadow-xs"
              style={{
                backgroundColor: CHIP_COLORS[category.id] || category.color,
              }}
            >
              <CategoryIconLg id={category.id} />
            </span>
            <h2 className="text-[24px] font-bold leading-[1.2] tracking-[-0.02em] text-[#2B2721] dark:text-[#F5F1E8]">
              {category.name}
            </h2>
          </div>
          <p className="mt-2 text-[15px] leading-[1.55] text-[#6E6E73] dark:text-[#A8A29A]">
            {category.desc}
            <br />
            <span className="font-['Hind_Siliguri'] text-[15px] leading-[1.75] text-[#2B2721]/80 dark:text-[#F5F1E8]/80">
              {category.bn} — {category.topics}
            </span>
          </p>
        </div>

        {/* Section Header: Lessons + count */}
        <div className="flex items-baseline justify-between pt-3 text-[13px] text-[#6E6E73] dark:text-[#A8A29A]">
          <span className="font-normal tracking-[0.04em] uppercase">
            Lessons
          </span>
          <span className="text-[13px] tabular-nums">
            {doneCount} of {lessons.length} done
          </span>
        </div>

        {/* Group Inset List matching prototype */}
        <div className="overflow-hidden rounded-[20px] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)] dark:bg-[#242019] dark:shadow-[0_1px_2px_rgba(0,0,0,0.3)]">
          {lessons.map((l: GrammarLesson, idx: number) => {
            const isDone = Boolean(completed[l.id]);

            return (
              <Link
                key={l.id}
                href={`/grammar/${category.id}/${l.id}`}
                className="relative flex min-h-[56px] w-full items-center gap-3 px-4 py-[11px] text-left transition-colors hover:bg-[rgba(120,120,128,0.06)] active:bg-[rgba(120,120,128,0.12)] dark:hover:bg-[rgba(120,120,128,0.12)] dark:active:bg-[rgba(120,120,128,0.24)]"
              >
                {idx > 0 && (
                  <div className="absolute top-0 left-[58px] right-0 h-[0.5px] bg-[rgba(60,60,67,0.14)] dark:bg-[rgba(245,241,232,0.13)]" />
                )}

                {/* Circular Number / Checkmark Badge (.lnum) */}
                <span
                  className={cn(
                    "flex size-[30px] shrink-0 items-center justify-center rounded-full text-[14px] font-semibold tabular-nums",
                    isDone
                      ? "bg-[#0F9D6E] text-white"
                      : "bg-[rgba(120,120,128,0.12)] text-[#6E6E73] dark:bg-[rgba(120,120,128,0.24)] dark:text-[#A8A29A]",
                  )}
                >
                  {isDone ? (
                    <Check className="size-[15px] stroke-[3]" />
                  ) : (
                    idx + 1
                  )}
                </span>

                <span className="min-w-0 flex-1">
                  <b className="block text-[16.5px] font-semibold leading-[1.3] tracking-[-0.01em] text-[#2B2721] dark:text-[#F5F1E8]">
                    {l.title}
                  </b>
                  <span className="mt-[1px] block font-['Hind_Siliguri'] text-[13.5px] leading-[1.75] text-[#6E6E73] dark:text-[#A8A29A]">
                    {l.bn} · {l.mins} min
                  </span>
                </span>

                <span className="text-[13px] font-semibold text-[#AEAEB2] dark:text-[#6E675C]">
                  {l.level}
                </span>

                <span className="text-[#AEAEB2] dark:text-[#6E675C]">
                  <ChevronRight className="size-[17px] stroke-[2.2]" />
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
