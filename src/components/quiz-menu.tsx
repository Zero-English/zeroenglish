"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BookOpenCheck,
  CalendarClock,
  ChevronRight,
  Flame,
  GraduationCap,
  Hourglass,
  Languages,
  RefreshCw,
  Timer,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { useT } from "@/components/language-provider";
import { cn } from "@/lib/utils";
import { useQuizHistory } from "@/lib/use-quiz-history";
import { useDailyGoal } from "@/lib/use-daily-goal";
import { requestGoogleLogin } from "@/lib/login-required";
import type { QuizExamPublicItem } from "@/types/quiz-exam";

type QuizCategory = "all" | "daily" | "study" | "exam";

interface QuizRowItem {
  id: string;
  category: "daily" | "study" | "exam";
  label: string;
  labelBn: string;
  desc: string;
  descBn: string;
  href: string;
  icon: LucideIcon;
  iconClassName: string;
  pill?: string;
  pillBn?: string;
}

const QUIZ_ITEMS: QuizRowItem[] = [
  {
    id: "daily",
    category: "daily",
    label: "Daily Practice",
    labelBn: "দৈনিক অনুশীলন",
    desc: "10 personalized questions (5 vocab + 5 grammar) · 20s each",
    descBn: "১০টি প্রশ্ন (৫ ভোকাব + ৫ গ্রামার) · প্রতিটি ২০ সেকেন্ড",
    href: "/quiz/daily",
    icon: Flame,
    iconClassName: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
    pill: "10 × 20s",
    pillBn: "১০ × ২০ সে.",
  },
  {
    id: "quick",
    category: "daily",
    label: "Quick Quiz",
    labelBn: "কুইক কুইজ",
    desc: "Rapid mixed 20-question blitz across grammar & class topics",
    descBn: "গ্রামার ও শ্রেণি টপিক থেকে দ্রুত ২০টি প্রশ্নের ব্লিৎজ",
    href: "/quiz/quick",
    icon: Zap,
    iconClassName: "bg-rose-500/15 text-rose-600 dark:text-rose-400",
    pill: "20 × 20s",
    pillBn: "২০ × ২০ সে.",
  },
  {
    id: "vocabulary",
    category: "study",
    label: "Vocabulary Practice",
    labelBn: "শব্দভাণ্ডার অনুশীলন",
    desc: "Oxford CEFR levels (A1–C2) & curated word lists with audio",
    descBn: "অক্সফোর্ড CEFR লেভেল (A1–C2) ও অডিওসহ শব্দ অনুশীলন",
    href: "/quiz/vocabulary",
    icon: Languages,
    iconClassName: "bg-sky-500/15 text-sky-600 dark:text-sky-400",
  },
  {
    id: "grammar",
    category: "study",
    label: "Grammar Topic Quizzes",
    labelBn: "গ্রামার টপিক কুইজ",
    desc: "Tenses, prepositions, articles, voice change & core rules",
    descBn: "টেন্স, প্রিপজিশন, আর্টিকেল, ভয়েস চেঞ্জ ও মূল নিয়ম",
    href: "/quiz/grammar",
    icon: BookOpenCheck,
    iconClassName: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
  },
  {
    id: "class",
    category: "study",
    label: "Class Based Quizzes",
    labelBn: "শ্রেণি ভিত্তিক কুইজ",
    desc: "Primary, SSC, HSC, IELTS, TOEFL, BCS & Admission tests",
    descBn: "প্রাথমিক, SSC, HSC, IELTS, BCS ও ভর্তি পরীক্ষার কুইজ",
    href: "/quiz/class",
    icon: GraduationCap,
    iconClassName: "bg-violet-500/15 text-violet-600 dark:text-violet-400",
  },
  {
    id: "mistakes",
    category: "study",
    label: "Mistake Bank Quiz",
    labelBn: "ভুল উত্তর কুইজ",
    desc: "Retest questions you previously missed to fix weak points",
    descBn: "পূর্বে ভুল হওয়া প্রশ্নগুলো পুনরায় অনুশীলন করুন",
    href: "/quiz/mistakes",
    icon: RefreshCw,
    iconClassName: "bg-teal-500/15 text-teal-600 dark:text-teal-400",
  },
  {
    id: "exam",
    category: "exam",
    label: "Quiz Exam Arena",
    labelBn: "কুইজ পরীক্ষা",
    desc: "Scheduled timed competitive exams & leaderboard rankings",
    descBn: "নির্ধারিত সময়ে লাইভ পরীক্ষা ও লিডারবোর্ড র‍্যাংকিং",
    href: "/quiz/exam",
    icon: CalendarClock,
    iconClassName: "bg-orange-500/15 text-orange-600 dark:text-orange-400",
  },
  {
    id: "results",
    category: "exam",
    label: "Past Exam Results",
    labelBn: "পূর্বের পরীক্ষার ফলাফল",
    desc: "Detailed accuracy, time spent & answer review analytics",
    descBn: "পূর্ববর্তী কুইজের ফলাফল, সময় ও উত্তর পর্যালোচনা",
    href: "/quiz/results",
    icon: BarChart3,
    iconClassName: "bg-indigo-500/15 text-indigo-600 dark:text-indigo-400",
  },
];

const GROUP_META: {
  key: "daily" | "study" | "exam";
  titleEn: string;
  titleBn: string;
}[] = [
  { key: "daily", titleEn: "Daily & Blitz", titleBn: "দৈনিক ও দ্রুত" },
  { key: "study", titleEn: "Skill Mastery", titleBn: "টপিক ও স্কিল" },
  { key: "exam", titleEn: "Exams & Results", titleBn: "পরীক্ষা ও ফলাফল" },
];

function formatCountdown(ms: number): string {
  const total = Math.max(0, ms);
  const secs = Math.ceil(total / 1000);
  const days = Math.floor(secs / 86400);
  const hours = Math.floor((secs % 86400) / 3600);
  const minutes = Math.floor((secs % 3600) / 60);
  const seconds = secs % 60;

  if (days > 0) return `${days}d ${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h ${minutes}m ${seconds}s`;
  if (minutes > 0) return `${minutes}m ${seconds}s`;
  return `${seconds}s`;
}

function pickNextExam(
  exams: QuizExamPublicItem[],
  now: number
): QuizExamPublicItem | null {
  if (exams.length === 0) return null;
  const open = exams
    .filter((e) => {
      const o = new Date(e.scheduledOpeningTime ?? "").getTime();
      const c = new Date(e.scheduledClosingTime ?? "").getTime();
      return Number.isFinite(o) && Number.isFinite(c) && now >= o && now < c;
    })
    .sort(
      (a, b) =>
        new Date(a.scheduledClosingTime ?? "").getTime() -
        new Date(b.scheduledClosingTime ?? "").getTime()
    );
  if (open.length > 0) return open[0];
  return (
    [...exams]
      .filter((e) => {
        const o = new Date(e.scheduledOpeningTime ?? "").getTime();
        return Number.isFinite(o) && o > now;
      })
      .sort(
        (a, b) =>
          new Date(a.scheduledOpeningTime ?? "").getTime() -
          new Date(b.scheduledOpeningTime ?? "").getTime()
      )[0] ?? null
  );
}

export function QuizMenu() {
  const t = useT();
  const { entries: history, loaded: historyLoaded } = useQuizHistory();
  const { streak } = useDailyGoal();

  const [exam, setExam] = useState<QuizExamPublicItem | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [selectedCategory, setSelectedCategory] = useState<QuizCategory>("all");

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch("/api/v1/quiz-exam/scheduled", {
          cache: "no-store",
        });
        const body = (await res.json()) as {
          data?: QuizExamPublicItem[];
          success?: boolean;
        };
        if (!cancelled && body.success && Array.isArray(body.data)) {
          setExam(pickNextExam(body.data, Date.now()));
        }
      } catch {
        // Exam countdown gracefully optional
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const opening = exam
    ? new Date(exam.scheduledOpeningTime ?? "").getTime()
    : NaN;
  const closing = exam
    ? new Date(exam.scheduledClosingTime ?? "").getTime()
    : NaN;
  const isOpen =
    Number.isFinite(opening) &&
    Number.isFinite(closing) &&
    now >= opening &&
    now < closing;
  const countdownTarget = isOpen ? closing : opening;
  const msLeft = Number.isFinite(countdownTarget) ? countdownTarget - now : 0;

  const total = history.length;
  const wins = history.filter((e) => e.win).length;
  const winRate = total > 0 ? Math.round((wins / total) * 100) : 0;

  const visibleGroups = useMemo(() => {
    const groups =
      selectedCategory === "all"
        ? GROUP_META
        : GROUP_META.filter((g) => g.key === selectedCategory);
    return groups.map((g) => ({
      ...g,
      items: QUIZ_ITEMS.filter((item) => item.category === g.key),
    }));
  }, [selectedCategory]);

  const categories = [
    { id: "all" as const, labelEn: "All", labelBn: "সবগুলো" },
    { id: "daily" as const, labelEn: "Daily", labelBn: "দৈনিক" },
    { id: "study" as const, labelEn: "Topics", labelBn: "টপিক" },
    { id: "exam" as const, labelEn: "Exams", labelBn: "পরীক্ষা" },
  ];

  return (
    <div className="mx-auto w-full max-w-[480px] md:max-w-[920px] lg:max-w-[1080px] px-4 md:px-9 lg:px-11 pt-2 pb-4">
      {/* Compact Stats + Segmented Filter */}
      <div className="space-y-3 mb-2">
        {(streak > 0 || (historyLoaded && total > 0)) && (
          <div className="flex flex-wrap items-center gap-2 px-0.5 text-xs text-muted-foreground">
            {streak > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 font-semibold text-amber-600 dark:text-amber-300">
                <Flame className="size-3.5 fill-amber-500 text-amber-500" />
                {streak}d {t("স্ট্রিক", "streak")}
              </span>
            )}
            {historyLoaded && total > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 font-medium text-foreground">
                <span className="font-semibold tabular-nums">{winRate}%</span>{" "}
                {t("জয়", "win rate")} · {wins}/{total}
              </span>
            )}
          </div>
        )}

        <div
          role="radiogroup"
          className="grid grid-cols-4 gap-0.5 rounded-[11px] bg-muted p-0.5 border border-border/50"
        >
          {categories.map((tab) => {
            const active = selectedCategory === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedCategory(tab.id)}
                className={cn(
                  "min-h-[36px] rounded-[9px] px-2 text-[13.5px] font-medium transition-all cursor-pointer",
                  active
                    ? "bg-card text-foreground font-semibold shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {t(tab.labelBn, tab.labelEn)}
              </button>
            );
          })}
        </div>

        {isOpen && exam && (
          <Link
            href="/quiz/exam"
            className="flex items-center justify-between rounded-[16px] border border-amber-500/25 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-700 dark:text-amber-300 transition-colors hover:bg-amber-500/15"
          >
            <div className="flex items-center gap-2 truncate">
              <span className="size-2 rounded-full bg-amber-500 animate-ping shrink-0" />
              <span className="font-bold uppercase tracking-wider text-[10.5px] shrink-0">
                {t("লাইভ পরীক্ষা", "LIVE NOW")}:
              </span>
              <span className="font-semibold truncate">{exam.title}</span>
            </div>
            <span className="flex items-center gap-1 font-bold shrink-0 tabular-nums ml-2">
              {formatCountdown(msLeft)}
              <ArrowRight className="size-3.5" />
            </span>
          </Link>
        )}
      </div>

      {/* Grouped Quiz Rows */}
      {visibleGroups.map((group) => (
        <div key={group.key}>
          <div className="text-[12.5px] font-semibold uppercase tracking-[0.05em] text-muted-foreground mx-4 mt-5 mb-2">
            {t(group.titleBn, group.titleEn)}
          </div>

          <div className="rounded-[20px] bg-card border border-border/60 shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden divide-y divide-border/50">
            {group.items.map((item) => {
              const Icon = item.icon;
              const isExam = item.id === "exam";

              return (
                <Link
                  key={item.id}
                  href={item.href}
                  onClick={(e) => {
                    if (item.href === "/quiz/daily" && requestGoogleLogin()) {
                      e.preventDefault();
                    }
                  }}
                  className="flex items-center gap-3 px-4 py-3 min-h-[56px] w-full text-left transition-colors hover:bg-muted/50 active:bg-muted"
                >
                  <span
                    className={cn(
                      "flex size-[34px] shrink-0 items-center justify-center rounded-[9px]",
                      item.iconClassName
                    )}
                  >
                    <Icon className="size-[18px]" />
                  </span>

                  <span className="flex-1 min-w-0">
                    <span className="block text-[15.5px] font-semibold leading-snug text-foreground">
                      {t(item.labelBn, item.label)}
                    </span>
                    <span className="block text-[13px] text-muted-foreground truncate mt-0.5">
                      {t(item.descBn, item.desc)}
                    </span>
                  </span>

                  {isExam && exam ? (
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold tabular-nums shrink-0",
                        isOpen
                          ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                          : "bg-sky-500/15 text-sky-700 dark:text-sky-300"
                      )}
                    >
                      {isOpen ? (
                        <Hourglass className="size-3" />
                      ) : (
                        <Timer className="size-3" />
                      )}
                      {formatCountdown(msLeft)}
                    </span>
                  ) : item.pill ? (
                    <span className="rounded-full bg-muted px-2.5 py-0.5 text-[11.5px] font-semibold text-muted-foreground shrink-0">
                      {t(item.pillBn ?? item.pill, item.pill)}
                    </span>
                  ) : null}

                  <ChevronRight className="size-4 shrink-0 text-muted-foreground/60" />
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
