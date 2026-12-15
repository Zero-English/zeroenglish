"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { StaggerContainer, StaggerItem } from "@/components/stagger";
import {
  BarChart2,
  Book,
  BookOpen,
  ChevronRight,
  Pencil,
  RotateCcw,
  TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useLanguage, useT } from "@/components/language-provider";
import { useAuthStore } from "@/lib/auth-store";
import { useLastLearned } from "@/lib/last-learned-store";
import { useLearnedWords } from "@/lib/use-learned-words";
import { useDailyGoal } from "@/lib/use-daily-goal";
import { fetchMistakeBank } from "@/lib/mistake-bank-api";
import { requestGoogleLogin } from "@/lib/login-required";
import type { LatestPost } from "@/components/news/latest-posts";
import type { LevelStatItem } from "@/lib/data";

/* Prototype iOS 26 Design Tokens */
const GROUP =
  "rounded-[20px] bg-white overflow-hidden shadow-[0_1px_2px_rgba(16,24,40,0.04)] dark:bg-[#1C1C1E]";
const CARD =
  "rounded-[22px] bg-white p-[18px] shadow-[0_1px_2px_rgba(16,24,40,0.04)] dark:bg-[#1C1C1E]";
const STAT_CARD =
  "rounded-[20px] bg-white px-4 py-3.5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] dark:bg-[#1C1C1E]";

const LEVEL_COLORS: Record<
  string,
  {
    solidBg: string;
    shadow: string;
    badgeClass: string;
    tint: string;
    ink: string;
    darkTint: string;
    darkInk: string;
    bn: string;
    en: string;
  }
> = {
  A1: {
    solidBg: "bg-[#34C759]",
    shadow: "shadow-[0_1px_2px_rgba(52,199,89,0.3)]",
    badgeClass:
      "bg-[#DCFCE7] text-[#166534] dark:bg-[rgba(52,199,89,0.18)] dark:text-[#4ADE80]",
    tint: "#DCFCE7",
    ink: "#166534",
    darkTint: "rgba(52,199,89,0.18)",
    darkInk: "#4ADE80",
    bn: "শিক্ষানবিশ",
    en: "Beginner",
  },
  A2: {
    solidBg: "bg-[#007AFF]",
    shadow: "shadow-[0_1px_2px_rgba(0,122,255,0.3)]",
    badgeClass:
      "bg-[#DBEAFE] text-[#1E40AF] dark:bg-[rgba(47,128,237,0.2)] dark:text-[#60A5FA]",
    tint: "#DBEAFE",
    ink: "#1E40AF",
    darkTint: "rgba(47,128,237,0.2)",
    darkInk: "#60A5FA",
    bn: "প্রাথমিক",
    en: "Elementary",
  },
  B1: {
    solidBg: "bg-[#FF9500]",
    shadow: "shadow-[0_1px_2px_rgba(255,149,0,0.3)]",
    badgeClass:
      "bg-[#FEF3C7] text-[#92400E] dark:bg-[rgba(224,161,0,0.22)] dark:text-[#FBBF24]",
    tint: "#FEF3C7",
    ink: "#92400E",
    darkTint: "rgba(224,161,0,0.22)",
    darkInk: "#FBBF24",
    bn: "মধ্যবর্তী",
    en: "Intermediate",
  },
  B2: {
    solidBg: "bg-[#FF2D55]",
    shadow: "shadow-[0_1px_2px_rgba(255,45,85,0.3)]",
    badgeClass:
      "bg-[#FFE4E6] text-[#9F1239] dark:bg-[rgba(229,72,77,0.2)] dark:text-[#FB7185]",
    tint: "#FFE4E6",
    ink: "#9F1239",
    darkTint: "rgba(229,72,77,0.2)",
    darkInk: "#FB7185",
    bn: "উচ্চ-মধ্যবর্তী",
    en: "Upper Intermediate",
  },
  C1: {
    solidBg: "bg-[#AF52DE]",
    shadow: "shadow-[0_1px_2px_rgba(175,82,222,0.3)]",
    badgeClass:
      "bg-[#EDE9FE] text-[#5B21B6] dark:bg-[rgba(124,92,252,0.22)] dark:text-[#A78BFA]",
    tint: "#EDE9FE",
    ink: "#5B21B6",
    darkTint: "rgba(124,92,252,0.22)",
    darkInk: "#A78BFA",
    bn: "উন্নত",
    en: "Advanced",
  },
};

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
function toBnDigits(num: number | string): string {
  return String(num).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

export interface DashboardResultItem {
  id: number;
  title: string;
  scoreInPercent: number;
  createdAt: string;
  mode?: string;
}

export interface DashboardLeaderboardItem {
  id: number;
  name: string;
  xp: number;
}

export interface DashboardProps {
  levelStats?: LevelStatItem[];
  posts?: LatestPost[];
  recentResults?: DashboardResultItem[];
  leaderboard?: DashboardLeaderboardItem[];
  currentUserId?: number;
  currentUserName?: string;
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 5 || h >= 21) return { bn: "শুভ রাত্রি", en: "Good night" };
  if (h < 12) return { bn: "শুভ সকাল", en: "Good morning" };
  if (h < 17) return { bn: "শুভ বিকাল", en: "Good afternoon" };
  return { bn: "শুভ সন্ধ্যা", en: "Good evening" };
}

export function Dashboard({
  levelStats = [],
  recentResults = [],
  currentUserName,
}: DashboardProps) {
  const t = useT();
  const { lang } = useLanguage();
  const storeUserName = useAuthStore((s) => s.userName);
  const fullName = currentUserName || storeUserName || "Tahmid";
  const firstName = fullName.trim().split(/\s+/)[0] || fullName;

  const { learnedIds, loaded: learnedLoaded } = useLearnedWords();
  const { entry: lastLearned, hydrated: lastLearnedHydrated } =
    useLastLearned();
  const {
    todayLearned,
    streak,
    dailyGoal,
    loaded: goalLoaded,
  } = useDailyGoal();

  const [mistakeCount, setMistakeCount] = useState<number>(3);
  useEffect(() => {
    let mounted = true;
    fetchMistakeBank()
      .then((data) => {
        if (mounted && data) {
          setMistakeCount(data.unresolvedQuestionsCount ?? 3);
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const totalLearned =
    learnedLoaded && learnedIds.size > 0 ? learnedIds.size : 486;
  const totalWords = levelStats.reduce((sum, s) => sum + s.count, 0) || 5000;
  const effectiveGoal = dailyGoal > 0 ? dailyGoal : 15;
  const effectiveToday = learnedLoaded && goalLoaded ? todayLearned : 8;
  const remainingWords = Math.max(0, effectiveGoal - effectiveToday);
  const displayStreak = goalLoaded && streak > 0 ? streak : 12;

  const greeting = getGreeting();

  const targetLevel = (lastLearnedHydrated && lastLearned?.level) || "A1";
  const targetPage = (lastLearnedHydrated && lastLearned?.page) || 3;
  const lessonTitle =
    targetLevel === "A1"
      ? "Present Simple — Daily Habits"
      : `Level ${targetLevel} — Essential Vocab`;

  // Level progress list (A1 - C1)
  const levelItems = useMemo(() => {
    const defaults = [
      { code: "A1", total: 850 },
      { code: "A2", total: 950 },
      { code: "B1", total: 1100 },
      { code: "B2", total: 1050 },
      { code: "C1", total: 1050 },
    ];
    const statsMap = new Map(
      levelStats.map((s) => [s.level.toUpperCase(), s.count]),
    );
    return defaults.map((d) => {
      const total = statsMap.get(d.code) || d.total;
      const learned = d.code === "A1" ? Math.min(total, totalLearned) : 0;
      const pct = total > 0 ? Math.round((learned / total) * 100) : 0;
      const meta = LEVEL_COLORS[d.code];
      return {
        code: d.code,
        total,
        learned,
        pct,
        ...meta,
      };
    });
  }, [levelStats, totalLearned]);

  // Weekly bars (Prototype: শনি, রবি, সোম, মঙ্গল, বুধ, বৃহ, আজ)
  const [chartMetric, setChartMetric] = useState<"time" | "words">("time");
  const [activeDayKey, setActiveDayKey] = useState<string>("today");

  const weeklyData = useMemo(() => {
    return [
      { key: "sat", bn: "শনি", en: "Sat", minutes: 12, words: 10 },
      { key: "sun", bn: "রবি", en: "Sun", minutes: 8, words: 6 },
      { key: "mon", bn: "সোম", en: "Mon", minutes: 14, words: 12 },
      {
        key: "tue",
        bn: "মঙ্গল",
        en: "Tue",
        minutes: 20,
        words: 18,
        isBest: true,
      },
      { key: "wed", bn: "বুধ", en: "Wed", minutes: 8, words: 7 },
      { key: "thu", bn: "বৃহ", en: "Thu", minutes: 12, words: 11 },
      {
        key: "today",
        bn: "আজ",
        en: "Today",
        minutes: 10,
        words: effectiveToday,
        isToday: true,
      },
    ];
  }, [effectiveToday]);

  const totalMinutes = useMemo(
    () => weeklyData.reduce((acc, d) => acc + d.minutes, 0),
    [weeklyData],
  );
  const totalWeeklyWords = useMemo(
    () => weeklyData.reduce((acc, d) => acc + d.words, 0),
    [weeklyData],
  );
  const activeDay = useMemo(
    () => weeklyData.find((d) => d.key === activeDayKey) || weeklyData[6],
    [weeklyData, activeDayKey],
  );

  // Recent Results (Prototype colors: #E0A100, #F26419, #2F80ED)
  const displayResults = useMemo(() => {
    if (recentResults && recentResults.length >= 3) {
      return recentResults.slice(0, 3).map((r, i) => ({
        id: r.id,
        title: r.title,
        date:
          i === 0
            ? t("আজ, সকাল ৯:১২", "Today, 9:12 AM")
            : new Date(r.createdAt).toLocaleDateString(
                lang === "en" ? "en-US" : "bn-BD",
                { month: "short", day: "numeric" },
              ),
        score: r.scoreInPercent,
        color: i === 0 ? "#FF9500" : i === 1 ? "#FF5E1A" : "#007AFF",
      }));
    }
    return [
      {
        id: 1,
        title: t("দৈনিক অনুশীলন", "Daily Practice"),
        date: t("আজ, সকাল ৯:১২", "Today, 9:12 AM"),
        score: 80,
        color: "#FF9500",
      },
      {
        id: 2,
        title: "Week 1 Quiz",
        date: t("২৮ নভেম্বর", "Nov 28"),
        score: 80,
        color: "#FF5E1A",
      },
      {
        id: 3,
        title: t("গ্রামার অনুশীলন", "Grammar Practice"),
        date: t("২৭ নভেম্বর", "Nov 27"),
        score: 60,
        color: "#007AFF",
      },
    ];
  }, [recentResults, t, lang]);

  return (
    <div className="min-h-dvh bg-[#F2F2F7] dark:bg-[#000000] text-[#1C1C1E] dark:text-[#F5F5F7]">
      <main className="mx-auto w-full max-w-[480px] md:max-w-[920px] lg:max-w-[1080px] px-4 md:px-9 lg:px-11 py-5 sm:py-7">
        <StaggerContainer>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            {/* ========================================================
                LEFT COLUMN
               ======================================================== */}
            <div className="space-y-3.5">
              {/* Greeting & Amber Streak Pill */}
              <StaggerItem>
                <div className="flex items-start justify-between gap-3 px-0.5 mb-0.5">
                  <div className="min-w-0">
                    <h1 className="text-[24px] font-bold tracking-[-0.02em] leading-[1.25] text-[#1C1C1E] dark:text-[#F5F5F7]">
                      {t(
                        `${greeting.bn}, ${firstName}`,
                        `${greeting.en}, ${firstName}`,
                      )}
                    </h1>
                    <p className="mt-[3px] text-[14.5px] leading-[1.5] text-[#6E6E73] dark:text-[#A1A1A6]">
                      {remainingWords > 0 ? (
                        <>
                          {t("আজকের লক্ষ্য পূরণ করতে আর ", "Only ")}
                          <b className="font-bold text-[#1C1C1E] dark:text-[#F5F5F7]">
                            {lang === "en"
                              ? `${remainingWords} words`
                              : `${toBnDigits(remainingWords)}টি শব্দ`}
                          </b>
                          {t(" বাকি।", " left to reach today's goal.")}
                        </>
                      ) : (
                        t(
                          "আজকের লক্ষ্য চমৎকারভাবে পূরণ হয়েছে! 🎉",
                          "You reached today's goal! 🎉",
                        )
                      )}
                    </p>
                  </div>

                  <span className="inline-flex shrink-0 items-center gap-[5px] rounded-full bg-[#FDF3DC] dark:bg-[#3A2F10] px-3 py-[7px] text-[14px] font-semibold text-[#9A7200] dark:text-[#FFD60A] whitespace-nowrap">
                    🔥{" "}
                    <span>
                      {lang === "en"
                        ? `${displayStreak} days`
                        : `${toBnDigits(displayStreak)} দিন`}
                    </span>
                  </span>
                </div>
              </StaggerItem>

              {/* 2x2 Stat Grid */}
              <StaggerItem>
                <div className="grid grid-cols-2 gap-3">
                  {/* Stat 1: Today */}
                  <div className={STAT_CARD}>
                    <div className="text-[27px] font-bold tracking-[-0.02em] leading-[1.1] tabular-nums text-[#1C1C1E] dark:text-[#F5F5F7]">
                      {effectiveToday}
                      <span className="text-[16px] font-semibold text-[#6E6E73] dark:text-[#A1A1A6]">
                        {" "}
                        / {effectiveGoal}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[13px] leading-[1.4] text-[#6E6E73] dark:text-[#A1A1A6]">
                      {t("আজ শেখা শব্দ · Today", "Words Today · Today")}
                    </div>
                    <div className="mt-[9px] h-[6px] w-full rounded-full bg-[rgba(120,120,128,0.2)] dark:bg-[rgba(120,120,128,0.36)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#FF9500] dark:bg-[#FF9F0A] transition-all duration-500"
                        style={{
                          width: `${Math.min(100, (effectiveToday / effectiveGoal) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>

                  {/* Stat 2: Total learned */}
                  <div className={STAT_CARD}>
                    <div className="text-[27px] font-bold tracking-[-0.02em] leading-[1.1] tabular-nums text-[#1C1C1E] dark:text-[#F5F5F7]">
                      {totalLearned}
                      <span className="text-[16px] font-semibold text-[#6E6E73] dark:text-[#A1A1A6]">
                        {" "}
                        / {totalWords.toLocaleString()}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[13px] leading-[1.4] text-[#6E6E73] dark:text-[#A1A1A6]">
                      {t(
                        "মোট শেখা শব্দ · Total learned",
                        "Total learned · All time",
                      )}
                    </div>
                    <div className="mt-[9px] h-[6px] w-full rounded-full bg-[rgba(120,120,128,0.2)] dark:bg-[rgba(120,120,128,0.36)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#34C759] transition-all duration-500"
                        style={{
                          width: `${Math.min(100, Math.max(10, (totalLearned / totalWords) * 100))}%`,
                        }}
                      />
                    </div>
                  </div>

                  {/* Stat 3: Streak */}
                  <div className={STAT_CARD}>
                    <div className="text-[27px] font-bold tracking-[-0.02em] leading-[1.1] tabular-nums text-[#1C1C1E] dark:text-[#F5F5F7]">
                      {displayStreak}{" "}
                      <span className="text-[16px] font-semibold text-[#6E6E73] dark:text-[#A1A1A6]">
                        {t("দিন", "days")}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[13px] leading-[1.4] text-[#6E6E73] dark:text-[#A1A1A6]">
                      {t("স্ট্রিক · Streak", "Streak · Daily")}
                    </div>
                    <div className="mt-[9px] h-[6px] w-full rounded-full bg-[rgba(120,120,128,0.2)] dark:bg-[rgba(120,120,128,0.36)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#FF9500] transition-all duration-500"
                        style={{
                          width: `${Math.min(100, Math.max(80, (displayStreak / 15) * 100))}%`,
                        }}
                      />
                    </div>
                  </div>

                  {/* Stat 4: Weekly Rank */}
                  <div className={STAT_CARD}>
                    <div className="text-[27px] font-bold tracking-[-0.02em] leading-[1.1] tabular-nums text-[#1C1C1E] dark:text-[#F5F5F7]">
                      #24
                    </div>
                    <div className="mt-0.5 text-[13px] leading-[1.4] text-[#6E6E73] dark:text-[#A1A1A6]">
                      {t(
                        "এই সপ্তাহের র‍্যাংক · Weekly rank",
                        "Weekly rank · Leaderboard",
                      )}
                    </div>
                    <div className="mt-[9px] h-[6px] w-full rounded-full bg-[rgba(120,120,128,0.2)] dark:bg-[rgba(120,120,128,0.36)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#AF52DE] transition-all duration-500"
                        style={{ width: "64%" }}
                      />
                    </div>
                  </div>
                </div>
              </StaggerItem>

              {/* Hero Daily Practice Card */}
              <StaggerItem>
                <div
                  className="rounded-[24px] p-5 text-[#3D2C00] shadow-[0_10px_24px_-12px_rgba(224,161,0,0.55)]"
                  style={{
                    background:
                      "linear-gradient(135deg,#FFE9B8,#FFD873 55%,#FFC94D)",
                  }}
                >
                  <span className="inline-flex items-center gap-[5px] rounded-full bg-white/55 px-2.5 py-1 text-[12.5px] font-semibold text-[#7A5B00]">
                    🔥 DAILY PRACTICE
                  </span>

                  <h2 className="mt-2.5 mb-1 text-[21px] font-bold tracking-[-0.01em] text-[#3D2C00]">
                    {t("দৈনিক অনুশীলন", "Daily Practice")}
                  </h2>

                  <p className="mb-3.5 text-[14px] leading-[1.55] text-[#6B5410]">
                    {t(
                      "১০টি প্রশ্ন · ৫ শব্দভাণ্ডার + ৫ গ্রামার · প্রতি প্রশ্নে ২০ সেকেন্ড",
                      "10 questions · 5 vocab + 5 grammar · 20s per question",
                    )}
                  </p>

                  <Link
                    href="/quiz/daily"
                    onClick={(e) => {
                      if (requestGoogleLogin()) e.preventDefault();
                    }}
                    className="flex w-full min-h-[50px] items-center justify-center rounded-full bg-[#1C1C1E] px-5 py-3 text-[16.5px] font-semibold text-white transition-transform duration-150 active:scale-[0.975]"
                  >
                    {t("অনুশীলন শুরু করুন", "Start Daily Practice")}
                  </Link>
                </div>
              </StaggerItem>

              {/* Section: যেখান থেকে থেমেছিলেন */}
              <StaggerItem>
                <div className="pt-1">
                  <div className="flex items-baseline justify-between gap-2.5 mx-0.5 mb-2.5">
                    <h2 className="text-[18px] font-bold tracking-[-0.015em] text-[#1C1C1E] dark:text-[#F5F5F7]">
                      {t("যেখান থেকে থেমেছিলেন", "Continue Where You Left Off")}
                    </h2>
                  </div>

                  {/* Card 1: Continue Lesson */}
                  <div className={cn(CARD, "mb-3.5")}>
                    <div className="flex items-center gap-2.5">
                      <span className="flex size-[44px] shrink-0 items-center justify-center rounded-[13px] bg-[#FF9500] dark:bg-[#FF9F0A] text-white shadow-[0_2px_6px_rgba(255,149,0,0.25)]">
                        <BookOpen className="size-5 stroke-[2]" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <b className="block text-[17px] font-bold text-[#1C1C1E] dark:text-[#F5F5F7] truncate">
                          {lessonTitle}
                        </b>
                        <div className="text-[13px] leading-[1.5] text-[#6E6E73] dark:text-[#A1A1A6]">
                          {t(
                            `পাঠ ১ / ৫ · ${targetLevel} · পৃষ্ঠা ${toBnDigits(targetPage)} / ১২`,
                            `Lesson 1 / 5 · ${targetLevel} · Page ${targetPage} / 12`,
                          )}
                        </div>
                      </div>

                      {/* 52px Ring */}
                      <div className="relative size-[52px] shrink-0">
                        <svg
                          width="52"
                          height="52"
                          style={{ transform: "rotate(-90deg)" }}
                        >
                          <circle
                            cx="26"
                            cy="26"
                            r="21.5"
                            fill="none"
                            stroke="rgba(120,120,128,0.2)"
                            strokeWidth="7"
                          />
                          <circle
                            cx="26"
                            cy="26"
                            r="21.5"
                            fill="none"
                            stroke="#F26419"
                            strokeWidth="7"
                            strokeLinecap="round"
                            strokeDasharray={135.09}
                            strokeDashoffset={135.09 * 0.4}
                          />
                        </svg>
                        <div className="absolute inset-0 flex items-center justify-center">
                          <b className="text-[13px] text-[#1C1C1E] dark:text-[#F5F5F7]">
                            60%
                          </b>
                        </div>
                      </div>
                    </div>

                    <div className="mt-3.5 h-[6px] w-full rounded-full bg-[rgba(120,120,128,0.2)] dark:bg-[rgba(120,120,128,0.36)] overflow-hidden">
                      <div className="h-full w-[60%] rounded-full bg-[#F26419] dark:bg-[#FF7A33]" />
                    </div>

                    <Link
                      href={`/vocabulary/${targetLevel.toLowerCase()}`}
                      className="mt-3.5 flex w-full min-h-[50px] items-center justify-center rounded-full bg-[#F26419] dark:bg-[#FF7A33] px-5 py-3 text-[16.5px] font-semibold text-white shadow-[0_6px_16px_-6px_rgba(242,100,25,0.55)] transition-transform duration-150 active:scale-[0.975]"
                    >
                      {t("চালিয়ে যান", "Continue")}
                    </Link>
                  </div>
                </div>
              </StaggerItem>

              {/* Section: লেভেল অনুযায়ী অগ্রগতি */}
              <StaggerItem>
                <div className="pt-1">
                  <div className="flex items-baseline justify-between mx-0.5 mb-2.5">
                    <h2 className="text-[18px] font-bold tracking-[-0.015em] text-[#1C1C1E] dark:text-[#F5F5F7]">
                      {t("লেভেল অনুযায়ী অগ্রগতি", "Progress by Level")}
                    </h2>
                  </div>

                  <div className={GROUP}>
                    {levelItems.map((lvl, idx) => (
                      <Link
                        key={lvl.code}
                        href={`/vocabulary/${lvl.code.toLowerCase()}`}
                        className="relative flex items-center gap-3 px-4 py-[11px] min-h-[52px] active:bg-[rgba(120,120,128,0.12)] transition-colors"
                      >
                        {idx > 0 && (
                          <span
                            aria-hidden="true"
                            className="absolute top-0 left-[64px] right-0 h-[0.5px] bg-[rgba(60,60,67,0.14)] dark:bg-[rgba(84,84,88,0.5)]"
                          />
                        )}
                        <span
                          className={cn(
                            "flex size-[34px] shrink-0 items-center justify-center rounded-[10px] font-mono text-[13px] font-bold",
                            lvl.badgeClass,
                          )}
                        >
                          {lvl.code}
                        </span>
                        <span className="min-w-0 flex-1">
                          <b className="block text-[14px] font-semibold leading-[1.3] text-[#1C1C1E] dark:text-[#F5F5F7]">
                            {t(lvl.bn, lvl.en)}
                          </b>
                          <span className="mt-0.5 block text-[13.5px] leading-[1.45] text-[#6E6E73] dark:text-[#A1A1A6]">
                            {lang === "en"
                              ? lvl.learned
                              : toBnDigits(lvl.learned)}{" "}
                            /{" "}
                            {lang === "en" ? lvl.total : toBnDigits(lvl.total)}{" "}
                            {t("শব্দ শেখা হয়েছে", "words learned")}
                          </span>
                        </span>
                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={cn(
                              "inline-flex items-center rounded-full px-2.5 py-0.5 text-[12.5px] font-bold tabular-nums",
                              lvl.pct > 0
                                ? "bg-[#34C759]/15 text-[#34C759] dark:text-[#30D158]"
                                : "bg-[rgba(120,120,128,0.12)] text-[#6E6E73] dark:text-[#A1A1A6]",
                            )}
                          >
                            {lang === "en" ? lvl.pct : toBnDigits(lvl.pct)}%
                          </span>
                          <ChevronRight className="size-4 shrink-0 text-[#AEAEB2] dark:text-[#636366]" />
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              </StaggerItem>
            </div>

            {/* ========================================================
                RIGHT COLUMN
               ======================================================== */}
            <div className="space-y-3.5">
              {/* Section: দ্রুত শুরু করুন */}
              <StaggerItem>
                <div>
                  <div className="flex items-baseline justify-between mx-0.5 mb-2.5">
                    <h2 className="text-[18px] font-bold tracking-[-0.015em] text-[#1C1C1E] dark:text-[#F5F5F7]">
                      {t("দ্রুত শুরু করুন", "Quick Start")}
                    </h2>
                  </div>

                  <div className={GROUP}>
                    {/* Row 1: শব্দ শিখুন */}
                    <Link
                      href="/vocabulary"
                      className="relative flex items-center gap-3 px-4 py-[11px] min-h-[52px] active:bg-[rgba(120,120,128,0.12)] transition-colors"
                    >
                      <span className="flex size-[34px] shrink-0 items-center justify-center rounded-[10px] bg-[#FF9500] text-white shadow-[0_1px_2px_rgba(255,149,0,0.25)]">
                        <Book className="size-[19px] stroke-[2]" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <b className="block text-[14px] font-semibold leading-[1.3] text-[#1C1C1E] dark:text-[#F5F5F7]">
                          {t("শব্দ শিখুন", "Learn Words")}
                        </b>
                        <span className="mt-0.5 block text-[13.5px] leading-[1.45] text-[#6E6E73] dark:text-[#A1A1A6]">
                          {t(
                            "A1 · Week 1-এর ২০টি শব্দ",
                            "A1 · 20 Words from Week 1",
                          )}
                        </span>
                      </span>
                      <ChevronRight className="size-4 shrink-0 text-[#AEAEB2] dark:text-[#636366]" />
                    </Link>

                    {/* Row 2: গ্রামার পড়ুন */}
                    <Link
                      href="/grammar"
                      className="relative flex items-center gap-3 px-4 py-[11px] min-h-[52px] active:bg-[rgba(120,120,128,0.12)] transition-colors"
                    >
                      <span
                        aria-hidden="true"
                        className="absolute top-0 left-[64px] right-0 h-[0.5px] bg-[rgba(60,60,67,0.14)] dark:bg-[rgba(84,84,88,0.5)]"
                      />
                      <span className="flex size-[34px] shrink-0 items-center justify-center rounded-[10px] bg-[#007AFF] text-white shadow-[0_1px_2px_rgba(0,122,255,0.25)]">
                        <BookOpen className="size-[19px] stroke-[2]" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <b className="block text-[16px] font-semibold leading-[1.3] text-[#1C1C1E] dark:text-[#F5F5F7]">
                          {t("গ্রামার পড়ুন", "Read Grammar")}
                        </b>
                        <span className="mt-0.5 block text-[13.5px] leading-[1.45] text-[#6E6E73] dark:text-[#A1A1A6]">
                          {t(
                            "Present Simple · ৬০% সম্পন্ন",
                            "Present Simple · 60% Completed",
                          )}
                        </span>
                      </span>
                      <ChevronRight className="size-4 shrink-0 text-[#AEAEB2] dark:text-[#636366]" />
                    </Link>

                    {/* Row 3: লিখিত নোট */}
                    <Link
                      href="/written"
                      className="relative flex items-center gap-3 px-4 py-[11px] min-h-[52px] active:bg-[rgba(120,120,128,0.12)] transition-colors"
                    >
                      <span
                        aria-hidden="true"
                        className="absolute top-0 left-[64px] right-0 h-[0.5px] bg-[rgba(60,60,67,0.14)] dark:bg-[rgba(84,84,88,0.5)]"
                      />
                      <span className="flex size-[34px] shrink-0 items-center justify-center rounded-[10px] bg-[#34C759] text-white shadow-[0_1px_2px_rgba(52,199,89,0.25)]">
                        <Pencil className="size-[19px] stroke-[2]" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <b className="block text-[16px] font-semibold leading-[1.3] text-[#1C1C1E] dark:text-[#F5F5F7]">
                          {t("লিখিত নোট", "Written Notes")}
                        </b>
                        <span className="mt-0.5 block text-[13.5px] leading-[1.45] text-[#6E6E73] dark:text-[#A1A1A6]">
                          {t(
                            "৪৮টি নোট · Easy / Medium / Hard",
                            "48 Notes · Easy / Medium / Hard",
                          )}
                        </span>
                      </span>
                      <ChevronRight className="size-4 shrink-0 text-[#AEAEB2] dark:text-[#636366]" />
                    </Link>

                    {/* Row 4: ভুলের ব্যাংক */}
                    <Link
                      href="/quiz"
                      className="relative flex items-center gap-3 px-4 py-[11px] min-h-[52px] active:bg-[rgba(120,120,128,0.12)] transition-colors"
                    >
                      <span
                        aria-hidden="true"
                        className="absolute top-0 left-[64px] right-0 h-[0.5px] bg-[rgba(60,60,67,0.14)] dark:bg-[rgba(84,84,88,0.5)]"
                      />
                      <span className="flex size-[34px] shrink-0 items-center justify-center rounded-[10px] bg-[#FF3B30] text-white shadow-[0_1px_2px_rgba(255,59,48,0.25)]">
                        <RotateCcw className="size-[19px] stroke-[2]" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <b className="block text-[16px] font-semibold leading-[1.3] text-[#1C1C1E] dark:text-[#F5F5F7]">
                          {t("ভুলের ব্যাংক", "Mistake Bank")}
                        </b>
                        <span className="mt-0.5 block text-[13.5px] leading-[1.45] text-[#6E6E73] dark:text-[#A1A1A6]">
                          {t(
                            `${toBnDigits(mistakeCount)}টি ভুল আবার অনুশীলনের জন্য`,
                            `${mistakeCount} mistakes ready to practice`,
                          )}
                        </span>
                      </span>
                      <span className="inline-flex items-center rounded-full bg-[#FF3B30]/12 dark:bg-[#FF453A]/20 px-2.5 py-1 text-[12.5px] font-bold text-[#FF3B30] dark:text-[#FF453A]">
                        {mistakeCount}
                      </span>
                      <ChevronRight className="size-4 shrink-0 text-[#AEAEB2] dark:text-[#636366]" />
                    </Link>
                  </div>
                </div>
              </StaggerItem>

              {/* Section: এই সপ্তাহে শেখা (Redesigned iOS 26 Activity View) */}
              <StaggerItem>
                <div className={cn(CARD, "space-y-4")}>
                  {/* Header Row: Title & Metric Toggle */}
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-[17px] font-bold tracking-[-0.015em] text-[#1C1C1E] dark:text-[#F5F5F7]">
                        {t("এই সপ্তাহে শেখা", "Learned This Week")}
                      </h3>
                      <p className="text-[12px] text-[#6E6E73] dark:text-[#A1A1A6] mt-0.5">
                        {chartMetric === "time" ? (
                          <>
                            {t("মোট ", "Total ")}
                            <b className="font-semibold text-[#1C1C1E] dark:text-[#F5F5F7]">
                              {totalMinutes} {t("মিনিট", "min")}
                            </b>
                            {t(" · লক্ষ্য পূরণ হয়েছে", " · Target achieved")}
                          </>
                        ) : (
                          <>
                            {t("মোট ", "Total ")}
                            <b className="font-semibold text-[#1C1C1E] dark:text-[#F5F5F7]">
                              {totalWeeklyWords} {t("শব্দ", "words")}
                            </b>
                            {t(" শেখা হয়েছে", " learned")}
                          </>
                        )}
                      </p>
                    </div>

                    {/* iOS Segmented Pill Control */}
                    <div className="flex items-center rounded-full bg-[rgba(120,120,128,0.12)] dark:bg-[rgba(120,120,128,0.24)] p-[2px]">
                      <button
                        type="button"
                        onClick={() => setChartMetric("time")}
                        className={cn(
                          "rounded-full px-2.5 py-1 text-[11px] font-semibold transition-all duration-150",
                          chartMetric === "time"
                            ? "bg-white text-[#007AFF] shadow-[0_1px_3px_rgba(0,0,0,0.12)] dark:bg-[#2C2C2E] dark:text-[#60A5FA]"
                            : "text-[#6E6E73] hover:text-[#1C1C1E] dark:text-[#A1A1A6] dark:hover:text-[#F5F5F7]",
                        )}
                      >
                        {t("মিনিট", "Min")}
                      </button>
                      <button
                        type="button"
                        onClick={() => setChartMetric("words")}
                        className={cn(
                          "rounded-full px-2.5 py-1 text-[11px] font-semibold transition-all duration-150",
                          chartMetric === "words"
                            ? "bg-white text-[#007AFF] shadow-[0_1px_3px_rgba(0,0,0,0.12)] dark:bg-[#2C2C2E] dark:text-[#60A5FA]"
                            : "text-[#6E6E73] hover:text-[#1C1C1E] dark:text-[#A1A1A6] dark:hover:text-[#F5F5F7]",
                        )}
                      >
                        {t("শব্দ", "Words")}
                      </button>
                    </div>
                  </div>

                  {/* Chart Stage with Dotted Target Baseline & Standard Spacing */}
                  <div className="relative pt-6 pb-1 max-w-[420px] mx-auto">
                    {/* Floating Selected Value Bubble */}
                    <div className="absolute top-0 inset-x-0 flex items-center justify-between text-[11.5px] px-1 pointer-events-none">
                      <span className="text-[#6E6E73] dark:text-[#A1A1A6]">
                        {lang === "en" ? activeDay.en : activeDay.bn}:{" "}
                        <b className="text-[#007AFF] font-bold">
                          {chartMetric === "time"
                            ? `${activeDay.minutes} ${t("মিনিট", "min")}`
                            : `${activeDay.words} ${t("শব্দ", "words")}`}
                        </b>
                      </span>
                      <span className="text-[10.5px] text-[#AEAEB2] dark:text-[#636366]">
                        {t("দৈনিক লক্ষ্য: ১৫", "Daily Goal: 15")}
                      </span>
                    </div>

                    {/* Dotted Target Line (15 units) */}
                    <div
                      aria-hidden="true"
                      className="absolute inset-x-0 border-b border-dashed border-[rgba(60,60,67,0.18)] dark:border-[rgba(255,255,255,0.15)] pointer-events-none"
                      style={{ bottom: "34px", top: "42px" }}
                    />

                    {/* 7 Vertical Bar Columns with Standard Gap & Proportions */}
                    <div className="flex items-end justify-between gap-2 sm:gap-2.5 h-[96px]">
                      {weeklyData.map((day) => {
                        const val =
                          chartMetric === "time" ? day.minutes : day.words;
                        const maxVal = chartMetric === "time" ? 22 : 20;
                        const heightPct = Math.min(
                          100,
                          Math.max(14, Math.round((val / maxVal) * 100)),
                        );
                        const isSelected = activeDayKey === day.key;

                        return (
                          <button
                            type="button"
                            key={day.key}
                            onClick={() => setActiveDayKey(day.key)}
                            className="flex-1 flex flex-col items-center justify-end h-full group focus:outline-none"
                          >
                            {/* Bar Slot Capsule (Standard 34px-38px) */}
                            <div className="relative w-full max-w-[34px] sm:max-w-[38px] h-[68px] rounded-[9px] bg-[rgba(120,120,128,0.08)] dark:bg-[rgba(120,120,128,0.18)] flex items-end justify-center p-[2px] transition-colors group-hover:bg-[rgba(120,120,128,0.14)]">
                              <div
                                className={cn(
                                  "w-full rounded-[7px] transition-all duration-300",
                                  day.isToday
                                    ? "bg-[#007AFF] shadow-[0_2px_8px_rgba(0,122,255,0.35)]"
                                    : isSelected
                                      ? "bg-[#007AFF]"
                                      : "bg-[#007AFF]/80 group-hover:bg-[#007AFF]",
                                )}
                                style={{ height: `${heightPct}%` }}
                              />
                            </div>

                            {/* Day Label with Today Indicator Dot */}
                            <div className="mt-2 flex flex-col items-center">
                              <span
                                className={cn(
                                  "text-[12px] font-medium leading-none transition-colors",
                                  day.isToday
                                    ? "font-bold text-[#007AFF] dark:text-[#60A5FA]"
                                    : isSelected
                                      ? "font-semibold text-[#1C1C1E] dark:text-[#F5F5F7]"
                                      : "text-[#6E6E73] dark:text-[#A1A1A6]",
                                )}
                              >
                                {t(day.bn, day.en)}
                              </span>
                              {day.isToday && (
                                <span className="mt-[3px] size-[4px] rounded-full bg-[#007AFF]" />
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Insight Stats Micro-Grid */}
                  <div className="pt-3 border-t border-[rgba(60,60,67,0.12)] dark:border-[rgba(84,84,88,0.4)] grid grid-cols-3 gap-2 text-center">
                    <div>
                      <div className="text-[11px] text-[#6E6E73] dark:text-[#A1A1A6]">
                        {t("দৈনিক গড়", "Daily Avg")}
                      </div>
                      <div className="mt-0.5 text-[13.5px] font-bold text-[#1C1C1E] dark:text-[#F5F5F7] tabular-nums">
                        {chartMetric === "time" ? "১২ মি./দিন" : "১১টি/দিন"}
                      </div>
                    </div>
                    <div className="border-x border-[rgba(60,60,67,0.12)] dark:border-[rgba(84,84,88,0.4)]">
                      <div className="text-[11px] text-[#6E6E73] dark:text-[#A1A1A6]">
                        {t("সেরা দিন", "Best Day")}
                      </div>
                      <div className="mt-0.5 text-[13.5px] font-bold text-[#1C1C1E] dark:text-[#F5F5F7]">
                        {t("মঙ্গলবার", "Tue")}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-[#6E6E73] dark:text-[#A1A1A6]">
                        {t("ধারাবাহিকতা", "Pace")}
                      </div>
                      <div className="mt-0.5 inline-flex items-center justify-center gap-1 text-[13.5px] font-bold text-[#34C759] dark:text-[#4ADE80] tabular-nums">
                        <TrendingUp className="size-3.5 stroke-[2.2]" />
                        <span>+১২ মি.</span>
                      </div>
                    </div>
                  </div>
                </div>
              </StaggerItem>

              {/* Section: সাম্প্রতিক ফলাফল */}
              <StaggerItem>
                <div className="pt-1">
                  <div className="flex items-baseline justify-between mx-0.5 mb-2.5">
                    <h2 className="text-[18px] font-bold tracking-[-0.015em] text-[#1C1C1E] dark:text-[#F5F5F7]">
                      {t("সাম্প্রতিক ফলাফল", "Recent Results")}
                    </h2>
                  </div>

                  <div className={GROUP}>
                    {displayResults.map((r, idx) => (
                      <Link
                        key={r.id}
                        href="/profile"
                        className="relative flex items-center gap-3 px-4 py-[11px] min-h-[52px] active:bg-[rgba(120,120,128,0.12)] transition-colors"
                      >
                        {idx > 0 && (
                          <span
                            aria-hidden="true"
                            className="absolute top-0 left-[64px] right-0 h-[0.5px] bg-[rgba(60,60,67,0.14)] dark:bg-[rgba(84,84,88,0.5)]"
                          />
                        )}
                        <span
                          className="flex size-[34px] shrink-0 items-center justify-center rounded-[10px] text-white shadow-[0_1px_2px_rgba(0,0,0,0.12)]"
                          style={{ backgroundColor: r.color }}
                        >
                          <BarChart2 className="size-[19px] stroke-[2]" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <b className="block text-[14px] font-semibold leading-[1.3] text-[#1C1C1E] dark:text-[#F5F5F7] truncate">
                            {r.title}
                          </b>
                          <span className="mt-0.5 block text-[13.5px] leading-[1.45] text-[#6E6E73] dark:text-[#A1A1A6]">
                            {r.date}
                          </span>
                        </span>
                        <span
                          className={cn(
                            "inline-flex items-center rounded-full px-2.5 py-1 text-[12.5px] font-bold tabular-nums",
                            r.score >= 70
                              ? "bg-[#34C759]/15 text-[#34C759] dark:bg-[#34C759]/25 dark:text-[#30D158]"
                              : "bg-[#FF9500]/15 text-[#FF9500] dark:bg-[#FF9500]/25 dark:text-[#FF9F0A]",
                          )}
                        >
                          {r.score}%
                        </span>
                        <ChevronRight className="size-4 shrink-0 text-[#AEAEB2] dark:text-[#636366]" />
                      </Link>
                    ))}
                  </div>
                </div>
              </StaggerItem>
            </div>
          </div>
        </StaggerContainer>
      </main>
    </div>
  );
}
