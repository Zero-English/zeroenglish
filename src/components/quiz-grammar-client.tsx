"use client";

import Link from "next/link";
import {
  ArrowLeft,
  ChevronRight,
  CircleAlert,
  Layers,
} from "lucide-react";
import { useT } from "@/components/language-provider";
import { quizTopicMeta, type QuizTopic } from "@/lib/quiz-sections";
import { useQuizMeta, type QuizTypeItem } from "@/lib/quiz-meta";
import { GrammarPracticeSession } from "@/components/quiz-grammar-practice";
import { cn } from "@/lib/utils";

const CARD =
  "rounded-[20px] border border-border/60 bg-card shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden";
const SECTION_H =
  "text-[12.5px] font-semibold uppercase tracking-[0.05em] text-muted-foreground mx-4 mt-1 mb-2";

const CHIP_COLORS = [
  "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
  "bg-sky-500/15 text-sky-600 dark:text-sky-400",
  "bg-violet-500/15 text-violet-600 dark:text-violet-400",
  "bg-amber-500/15 text-amber-600 dark:text-amber-400",
  "bg-rose-500/15 text-rose-600 dark:text-rose-400",
  "bg-teal-500/15 text-teal-600 dark:text-teal-400",
  "bg-indigo-500/15 text-indigo-600 dark:text-indigo-400",
  "bg-orange-500/15 text-orange-600 dark:text-orange-400",
];

function resolveSelectedTopics(
  quizTypes: QuizTypeItem[],
  slug: string | undefined
): { topic: QuizTopic; questionCount: number } | null {
  if (!slug) return null;
  const item = quizTypes.find((t) => t.name === slug);
  if (!item) return null;
  return { topic: quizTopicMeta(item.name), questionCount: item.questionCount };
}

export function QuizGrammarClient({
  selectedTopicSlug,
}: {
  selectedTopicSlug?: string;
}) {
  const t = useT();
  const { data, loading, error, reload } = useQuizMeta();

  const quizTypes = data?.quizTypes ?? [];
  const selected = resolveSelectedTopics(quizTypes, selectedTopicSlug);

  return (
    <div className="mx-auto w-full max-w-[480px] md:max-w-[920px] lg:max-w-[1080px] px-4 md:px-9 lg:px-11 pt-2 pb-4">
      {loading && selectedTopicSlug ? (
        <div className="animate-pulse space-y-3 mt-2">
          <div className="h-14 rounded-[20px] bg-muted" />
          <div className="h-48 rounded-[20px] bg-muted" />
        </div>
      ) : error && selectedTopicSlug ? (
        <div className={cn(CARD, "p-8 text-center mt-2")}>
          <div className="inline-flex items-center justify-center size-11 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400 mb-3">
            <CircleAlert className="size-5" />
          </div>
          <h3 className="text-base font-semibold text-foreground mb-1">
            {t("কুইজটি লোড করা যায়নি", "Couldn't load this quiz")}
          </h3>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            {t(
              "আপনার ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।",
              "Check your internet connection and try again."
            )}
          </p>
          <Link
            href="/quiz/grammar"
            className="inline-flex mt-5 rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground"
          >
            {t("সব গ্রামার টপিক", "All grammar topics")}
          </Link>
        </div>
      ) : selectedTopicSlug && !selected ? (
        <TopicNotFound />
      ) : selected ? (
        <SelectedTopicView selected={selected} />
      ) : (
        <div>
          <div className={SECTION_H}>
            {t("গ্রামার টপিকসমূহ", "Grammar Topics")}
          </div>

          {loading ? (
            <div className={cn(CARD, "divide-y divide-border/50")}>
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-14 animate-pulse bg-muted/30" />
              ))}
            </div>
          ) : error ? (
            <div className={cn(CARD, "p-8 text-center")}>
              <p className="text-sm font-semibold text-foreground">
                {t("কুইজের তালিকা লোড করা যায়নি", "Couldn't load the quiz list")}
              </p>
              <button
                type="button"
                onClick={reload}
                className="mt-4 cursor-pointer rounded-full bg-primary px-6 py-2.5 text-xs font-semibold text-primary-foreground"
              >
                {t("আবার চেষ্টা করুন", "Try again")}
              </button>
            </div>
          ) : quizTypes.length === 0 ? (
            <div className={cn(CARD, "p-8 text-center")}>
              <p className="text-sm text-muted-foreground">
                {t("এখনো কোনো গ্রামার টপিক কুইজ নেই।", "No grammar topic quizzes yet.")}
              </p>
            </div>
          ) : (
            <div className={cn(CARD, "divide-y divide-border/50")}>
              {[...quizTypes]
                .sort((a, b) => b.questionCount - a.questionCount)
                .map((item, i) => {
                  const topic = quizTopicMeta(item.name);
                  const Icon = topic.icon;
                  return (
                    <Link
                      key={item.name}
                      href={`/quiz/grammar?topic=${encodeURIComponent(item.name)}`}
                      className="flex items-center gap-3 px-4 py-3 min-h-[56px] w-full text-left transition-colors hover:bg-muted/50 active:bg-muted"
                    >
                      <span
                        className={cn(
                          "flex size-[34px] shrink-0 items-center justify-center rounded-[9px]",
                          CHIP_COLORS[i % CHIP_COLORS.length]
                        )}
                      >
                        <Icon className="size-[18px]" />
                      </span>

                      <span className="flex-1 min-w-0">
                        <span className="block text-[15.5px] font-semibold leading-snug text-foreground">
                          {t(topic.labelBn, topic.label)}
                        </span>
                        <span className="block text-[13px] text-muted-foreground truncate mt-0.5">
                          {t(topic.descBn, topic.desc)}
                        </span>
                      </span>

                      <span className="rounded-full bg-muted px-2.5 py-0.5 text-[11.5px] font-semibold tabular-nums text-muted-foreground shrink-0">
                        {item.questionCount}
                      </span>

                      <ChevronRight className="size-4 shrink-0 text-muted-foreground/60" />
                    </Link>
                  );
                })}
            </div>
          )}

          <div className="text-center mt-4">
            <Link
              href="/quiz"
              className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors py-1"
            >
              <ArrowLeft className="size-3.5" />
              <span>{t("সব কুইজে ফিরুন", "All Quizzes")}</span>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

function TopicNotFound() {
  const t = useT();
  return (
    <div className={cn(CARD, "p-8 text-center mt-2")}>
      <div className="inline-flex items-center justify-center size-11 rounded-xl bg-muted mb-3">
        <CircleAlert className="size-5 text-muted-foreground" />
      </div>
      <h3 className="text-base font-semibold text-foreground mb-1">
        {t("টপিক পাওয়া যায়নি", "Topic not found")}
      </h3>
      <p className="text-xs text-muted-foreground max-w-sm mx-auto">
        {t(
          "এই গ্রামার টপিকটি খুঁজে পাওয়া যায়নি। নিচের বাটনে ক্লিক করে সব টপিক দেখুন।",
          "We couldn't find that grammar topic. Browse all topics instead."
        )}
      </p>
      <Link
        href="/quiz/grammar"
        className="inline-flex mt-5 rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground"
      >
        {t("সব গ্রামার টপিক", "All grammar topics")}
      </Link>
    </div>
  );
}

function SelectedTopicView({
  selected,
}: {
  selected: { topic: QuizTopic; questionCount: number };
}) {
  const t = useT();
  const topic = selected.topic;
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Link
          href="/quiz/grammar"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="size-3.5" />
          {t("সব গ্রামার টপিক", "All grammar topics")}
        </Link>
        {selected.questionCount > 0 && (
          <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-foreground">
            {t(
              `${selected.questionCount}টি প্রশ্ন`,
              `${selected.questionCount} questions`
            )}
          </span>
        )}
      </div>

      <div className={cn(CARD, "px-4 py-3.5 flex items-center gap-3")}>
        <span className="flex size-[34px] shrink-0 items-center justify-center rounded-[9px] bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
          <topic.icon className="size-[18px]" />
        </span>
        <div className="min-w-0 flex-1">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            <Layers className="size-3 text-primary" />
            {t("টপিক কুইজ", "Topic Quiz")}
          </span>
          <h2 className="text-[16px] font-semibold text-foreground">
            {t(topic.labelBn, topic.label)}
          </h2>
        </div>
      </div>

      {selected.questionCount === 0 ? (
        <NoQuizzesYet topic={topic} />
      ) : (
        <GrammarPracticeSession topic={topic} />
      )}
    </div>
  );
}

function NoQuizzesYet({ topic }: { topic: QuizTopic }) {
  const t = useT();
  return (
    <div className={cn(CARD, "p-8 text-center")}>
      <div className="inline-flex items-center justify-center size-11 rounded-xl bg-muted mb-3">
        <CircleAlert className="size-5 text-muted-foreground" />
      </div>
      <h3 className="text-base font-semibold text-foreground mb-1">
        {t("এই টপিকে এখনো কোনো কুইজ নেই", "No quizzes for this topic yet")}
      </h3>
      <p className="text-xs text-muted-foreground max-w-sm mx-auto">
        {t(
          `${topic.labelBn} টপিকে এখনো কোনো অনুশীলন প্রশ্ন যোগ করা হয়নি। অন্য টপিক থেকে অনুশীলন করুন।`,
          `No practice questions have been added for ${topic.label} yet. Try another topic in the meantime.`
        )}
      </p>
      <Link
        href="/quiz/grammar"
        className="inline-flex mt-5 rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground"
      >
        {t("আরেকটি টপিক বেছে নিন", "Pick another topic")}
      </Link>
    </div>
  );
}
