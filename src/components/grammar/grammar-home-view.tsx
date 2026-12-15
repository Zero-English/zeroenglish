"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { GrammarData } from "@/types/grammar";

function CategoryIcon({ id }: { id: string }) {
  if (id === "tenses") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="#fff"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-[19px]"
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
        className="size-[19px]"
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
        className="size-[19px]"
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
        className="size-[19px]"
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
      className="size-[19px]"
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

interface GrammarHomeViewProps {
  data: GrammarData;
}

export function GrammarHomeView({ data }: GrammarHomeViewProps) {
  const { categories, catLessons, lessons } = data;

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

  const totalLessons = lessons.length;
  const completedCount = lessons.filter((l) => completed[l.id]).length;
  const overallPct = Math.round(
    totalLessons > 0 ? (completedCount / totalLessons) * 100 : 0,
  );

  const getCatDoneCount = (cid: string) => {
    const ids = catLessons[cid] || [];
    return ids.filter((id) => completed[id]).length;
  };

  return (
    <div className="min-h-dvh bg-[#F2F2F7] text-[#2B2721] transition-colors dark:bg-[#000000] dark:text-[#F5F1E8]">
      <div className="mx-auto w-full max-w-[480px] md:max-w-[920px] lg:max-w-[1080px] px-4 md:px-9 lg:px-11 py-5 sm:py-7 space-y-4">
        {/* Intro Text matching prototype */}
        <p className="text-[15px] leading-[1.55] text-[#6E6E73] dark:text-[#A8A29A]">
          Practical grammar for everyday conversation — no heavy textbook rules.
          <br />
          <span className="font-['Hind_Siliguri'] text-[15px] leading-[1.75] text-[#2B2721] dark:text-[#F5F1E8]">
            প্রতিটি লেসন ছোট, সহজ আর বাংলায় বোঝানো।
          </span>
        </p>

        {/* Slim Progress Bar */}
        <div className="pt-1">
          <div className="flex items-baseline justify-between text-[13.5px] text-[#6E6E73] dark:text-[#A8A29A]">
            <span>
              {completedCount} of {totalLessons} lessons complete
            </span>
            <span className="font-semibold text-[#2B2721] tabular-nums dark:text-[#F5F1E8]">
              {overallPct}%
            </span>
          </div>
          <div className="mt-[7px] h-[6px] overflow-hidden rounded-full bg-[rgba(120,120,128,0.22)] dark:bg-[rgba(120,120,128,0.36)]">
            <i
              className="block h-full rounded-full bg-[#F26419] transition-all duration-500 ease-out dark:bg-[#FF7A33]"
              style={{ width: `${overallPct}%` }}
            />
          </div>
        </div>

        {/* Section Header */}
        <div className="pt-2 text-[13px] font-normal tracking-[0.04em] uppercase text-[#6E6E73] dark:text-[#A8A29A]">
          Categories
        </div>

        {/* Inset Group List matching prototype */}
        <div className="overflow-hidden rounded-[20px] bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)] dark:bg-[#242019] dark:shadow-[0_1px_2px_rgba(0,0,0,0.3)]">
          {categories.map((c, idx) => {
            const done = getCatDoneCount(c.id);
            const totalInCat = catLessons[c.id]?.length || 0;

            return (
              <Link
                key={c.id}
                href={`/grammar/${c.id}`}
                className="relative flex min-h-[56px] w-full items-center gap-3 px-4 py-[11px] text-left transition-colors hover:bg-[rgba(120,120,128,0.06)] active:bg-[rgba(120,120,128,0.12)] dark:hover:bg-[rgba(120,120,128,0.12)] dark:active:bg-[rgba(120,120,128,0.24)]"
              >
                {idx > 0 && (
                  <div className="absolute top-0 left-[62px] right-0 h-[0.5px] bg-[rgba(60,60,67,0.14)] dark:bg-[rgba(245,241,232,0.13)]" />
                )}

                <span
                  className="flex size-[34px] shrink-0 items-center justify-center rounded-[9px] text-white"
                  style={{
                    backgroundColor: CHIP_COLORS[c.id] || c.color,
                  }}
                >
                  <CategoryIcon id={c.id} />
                </span>

                <span className="min-w-0 flex-1">
                  <b className="block text-[16.5px] font-semibold leading-[1.3] tracking-[-0.01em] text-[#2B2721] dark:text-[#F5F1E8]">
                    {c.name}
                  </b>
                  <span className="mt-[1px] block font-['Hind_Siliguri'] text-[13.5px] leading-[1.75] text-[#6E6E73] dark:text-[#A8A29A]">
                    {c.bn}
                  </span>
                </span>

                <span className="text-[15px] tabular-nums text-[#6E6E73] dark:text-[#A8A29A]">
                  {done}/{totalInCat}
                </span>

                <span className="text-[#AEAEB2] dark:text-[#6E675C]">
                  <ChevronRight className="size-[17px] stroke-[2.2]" />
                </span>
              </Link>
            );
          })}
        </div>

        {/* Footnote matching prototype */}
        <p className="pt-3 text-center text-[12.5px] text-[#AEAEB2] dark:text-[#6E675C]">
          18 lessons · A1–B1 · Learn what matters
        </p>
      </div>
    </div>
  );
}
