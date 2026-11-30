"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useLearnedWords } from "@/lib/use-learned-words";
import { useLanguage, useT } from "@/components/language-provider";
import { Play } from "lucide-react";
import { cn } from "@/lib/utils";

interface LevelHeroProps {
  level: string;
  label: string;
  labelBn: string;
  gradient?: string;
  text?: string;
  bg?: string;
  border?: string;
  solid?: string;
  stroke?: string;
  totalCount: number;
  categoryCount?: number;
  categoryLabel?: string;
  introEn?: string;
  introBn?: string;
  topics?: { en: string; bn: string }[];
  levelWordIds: number[];
  className?: string;
}

const CEFR_BADGES: Record<string, { badgeClass: string; stroke: string }> = {
  A1: {
    badgeClass:
      "bg-[#DCFCE7] text-[#166534] dark:bg-[rgba(52,199,89,0.18)] dark:text-[#4ADE80]",
    stroke: "#34C759",
  },
  A2: {
    badgeClass:
      "bg-[#DBEAFE] text-[#1E40AF] dark:bg-[rgba(47,128,237,0.2)] dark:text-[#60A5FA]",
    stroke: "#007AFF",
  },
  B1: {
    badgeClass:
      "bg-[#FEF3C7] text-[#92400E] dark:bg-[rgba(224,161,0,0.22)] dark:text-[#FBBF24]",
    stroke: "#FF9500",
  },
  B2: {
    badgeClass:
      "bg-[#FFE4E6] text-[#9F1239] dark:bg-[rgba(229,72,77,0.2)] dark:text-[#FB7185]",
    stroke: "#FF2D55",
  },
  C1: {
    badgeClass:
      "bg-[#EDE9FE] text-[#5B21B6] dark:bg-[rgba(124,92,252,0.22)] dark:text-[#A78BFA]",
    stroke: "#AF52DE",
  },
  C2: {
    badgeClass:
      "bg-[#FDF2F8] text-[#9D174D] dark:bg-[rgba(219,39,119,0.2)] dark:text-[#F472B6]",
    stroke: "#D946EF",
  },
};

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
function toBn(num: number | string): string {
  return String(num).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

export function LevelHero({
  level,
  label,
  labelBn,
  totalCount,
  levelWordIds,
  className,
}: LevelHeroProps) {
  const { learnedIds, loaded } = useLearnedWords();
  const { lang } = useLanguage();
  const t = useT();

  const learnedIdsSet = useMemo(() => new Set(levelWordIds), [levelWordIds]);
  const learned = useMemo(() => {
    if (!loaded) return 0;
    let count = 0;
    for (const id of learnedIds) {
      if (learnedIdsSet.has(Number(id))) count++;
    }
    return count;
  }, [learnedIds, learnedIdsSet, loaded]);

  const pct = totalCount > 0 ? Math.round((learned / totalCount) * 100) : 0;
  const remaining = Math.max(0, totalCount - learned);

  const upperLevel = level.toUpperCase();
  const badgeConfig = CEFR_BADGES[upperLevel] ?? CEFR_BADGES.A1;

  const fmt = (n: number | string) => (lang === "en" ? String(n) : toBn(n));

  // Circular progress ring calculations
  const size = 52;
  const strokeWidth = 5;
  const radius = (size - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - Math.min(pct, 100) / 100);

  return (
    <section className={cn("pt-4 pb-2", className)}>
      {/* iOS Minimal Level Card */}
      <div className="rounded-[22px] bg-white p-4 sm:p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] dark:bg-[#1C1C1E]">
        {/* Top: Square Level Badge + Level Info + Circular Progress Ring */}
        <div className="flex items-center gap-3 sm:gap-4">
          <span
            className={cn(
              "flex size-13 sm:size-14 shrink-0 items-center justify-center rounded-[16px] font-mono text-[19px] sm:text-[21px] font-bold shadow-xs",
              badgeConfig.badgeClass,
            )}
          >
            {upperLevel}
          </span>

          <div className="min-w-0 flex-1">
            <h1 className="text-[17px] sm:text-[22px] font-bold leading-tight tracking-tight text-[#1C1C1E] dark:text-[#F5F5F7]">
              {t(labelBn, label)}
            </h1>
            <p className="mt-0.5 text-[12.5px] sm:text-[13.5px] text-[#6E6E73] dark:text-[#A1A1A6] leading-snug truncate">
              {t(
                `দৈনন্দিন জীবনের ${fmt(totalCount)}+ মৌলিক শব্দ`,
                `${fmt(totalCount)}+ core foundational words`,
              )}
            </p>
          </div>

          {/* Minimal Circular Progress Ring */}
          <div className="relative flex shrink-0 items-center justify-center">
            <svg
              width={size}
              height={size}
              className="-rotate-90 transform"
              aria-label={`${pct}% completed`}
            >
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth={strokeWidth}
                className="text-[rgba(120,120,128,0.16)] dark:text-[rgba(120,120,128,0.26)]"
              />
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={badgeConfig.stroke}
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-500 ease-out"
              />
            </svg>
            <span className="absolute text-[12px] font-bold tabular-nums text-[#1C1C1E] dark:text-[#F5F5F7]">
              {pct}%
            </span>
          </div>
        </div>

        {/* Bottom Row: Metrics & Quick Quiz Action */}
        <div className="mt-3.5 flex items-center justify-between border-t border-[rgba(60,60,67,0.1)] pt-3 text-[13px] dark:border-[rgba(84,84,88,0.4)]">
          <div className="flex items-center gap-3.5 sm:gap-6 text-[#6E6E73] dark:text-[#A1A1A6]">
            <span>
              {t("মোট", "Total")}{" "}
              <b className="font-mono text-[#1C1C1E] dark:text-[#F5F5F7]">
                {fmt(totalCount)}
              </b>
            </span>
            <span>
              {t("শেখা", "Learned")}{" "}
              <b className="font-mono text-[#1C1C1E] dark:text-[#F5F5F7]">
                {fmt(learned)}
              </b>
            </span>
            <span>
              {t("বাকি", "Remaining")}{" "}
              <b className="font-mono text-[#1C1C1E] dark:text-[#F5F5F7]">
                {fmt(remaining)}
              </b>
            </span>
          </div>

          <Link
            href={`/quiz/vocabulary?level=${upperLevel}`}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#1C1C1E] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition-all hover:bg-black active:scale-95 dark:bg-white dark:text-[#1C1C1E] dark:hover:bg-zinc-200"
            title={t("কুইজ অনুশীলন", "Practice Quiz")}
          >
            <Play className="size-3 fill-current" />
            <span>{t("কুইজ", "Quiz")}</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
