"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { useT } from "@/components/language-provider";
import { useQuizChrome } from "@/lib/quiz-chrome";
import { useAuthStore } from "@/lib/auth-store";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { requestGoogleLogin } from "@/lib/login-required";
import { GoogleIcon } from "@/components/login-required-drawer";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CalendarCheck,
  Check,
  ChevronRight,
  CircleAlert,
  Clock,
  Flame,
  Layers,
  Timer,
  X,
} from "lucide-react";

export interface DailyPracticeOption {
  text: string;
  correct: boolean;
}

export interface DailyPracticeQuestion {
  id: number;
  type: "VOCABULARY" | "GRAMMAR";
  category: string;
  questionText: string;
  options: DailyPracticeOption[];
  difficultyLevel: string;
  explanation?: string;
  wordId?: number;
  questionId?: number;
}

interface IncorrectRecord {
  question: DailyPracticeQuestion;
  correctAnswer: string;
  userAnswer: string;
}

type Phase = "intro" | "loading" | "error" | "empty" | "quiz" | "results" | "completed";

const TIME_PER_QUESTION = 20;

const CARD =
  "rounded-[20px] border border-border/60 bg-card shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden";
const SECTION_H =
  "text-[12.5px] font-semibold uppercase tracking-[0.05em] text-muted-foreground mx-4 mt-5 mb-2";

function fmtDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function newClientId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `dp-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function QuizDailyClient() {
  const t = useT();
  const authStatus = useAuthStore((s) => s.status);
  const userId = useAuthStore((s) => s.userId);
  const isGoogleAuth = authStatus === "google" && userId != null;

  const [phase, setPhase] = useState<Phase>("intro");
  const [streak, setStreak] = useState(0);
  const [nextResetSeconds, setNextResetSeconds] = useState(0);
  const [todayResult, setTodayResult] = useState<{
    scoreInPercent: number;
    correctAnswers: number;
    questionCount: number;
    timeTotalQuiz: number;
  } | null>(null);

  const [questions, setQuestions] = useState<DailyPracticeQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [timeLeft, setTimeLeft] = useState(TIME_PER_QUESTION);
  const [deadlineAt, setDeadlineAt] = useState<number | null>(null);
  const [incorrectAnswers, setIncorrectAnswers] = useState<IncorrectRecord[]>([]);
  const [exitOpen, setExitOpen] = useState(false);

  const isAnsweredRef = useRef(false);
  const questionsRef = useRef<DailyPracticeQuestion[]>([]);
  const currentIndexRef = useRef(0);
  const startedAtRef = useRef<number | null>(null);
  const correctWordIdsRef = useRef<number[]>([]);
  const incorrectWordIdsRef = useRef<number[]>([]);
  const correctQuestionIdsRef = useRef<number[]>([]);
  const incorrectQuestionIdsRef = useRef<number[]>([]);

  useEffect(() => {
    isAnsweredRef.current = isAnswered;
  }, [isAnswered]);
  useEffect(() => {
    questionsRef.current = questions;
  }, [questions]);
  useEffect(() => {
    currentIndexRef.current = currentIndex;
  }, [currentIndex]);

  const setQuizChromeHidden = useQuizChrome((s) => s.setHidden);
  useEffect(() => {
    const active = phase === "quiz";
    setQuizChromeHidden(active);
    return () => setQuizChromeHidden(false);
  }, [phase, setQuizChromeHidden]);

  const loadDailyData = useCallback(() => {
    let cancelled = false;
    const clientDate = fmtDate(new Date());

    fetch(`/api/v1/quiz/daily?clientDate=${clientDate}`, { cache: "no-store" })
      .then((res) => {
        if (cancelled) return null;
        if (res.status === 401) {
          setPhase("intro");
          return null;
        }
        return res.json();
      })
      .then((json) => {
        if (cancelled || !json) return;
        if (!json.success) {
          setPhase("error");
          return;
        }
        setStreak(json.data.streak ?? 0);
        setNextResetSeconds(json.data.nextResetSeconds ?? 0);
        if (json.data.completedToday) {
          setTodayResult(json.data.todayResult ?? null);
          setPhase("completed");
        } else if (
          Array.isArray(json.data.questions) &&
          json.data.questions.length > 0
        ) {
          setQuestions(json.data.questions);
          setPhase("intro");
        } else {
          setPhase("intro");
        }
      })
      .catch(() => {
        if (!cancelled) setPhase("error");
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!isGoogleAuth) return;
    return loadDailyData();
  }, [isGoogleAuth, loadDailyData]);

  function handleStart() {
    if (requestGoogleLogin()) return;
    if (questions.length === 0) {
      setPhase("loading");
      loadDailyData();
      return;
    }

    const now = Date.now();
    setCurrentIndex(0);
    setScore(0);
    setIncorrectAnswers([]);
    correctWordIdsRef.current = [];
    incorrectWordIdsRef.current = [];
    correctQuestionIdsRef.current = [];
    incorrectQuestionIdsRef.current = [];
    setSelectedAnswer(null);
    setIsAnswered(false);
    setTimeLeft(TIME_PER_QUESTION);
    setDeadlineAt(now + TIME_PER_QUESTION * 1000);
    startedAtRef.current = now;
    setPhase("quiz");
  }

  function handleNext() {
    if (currentIndexRef.current >= questionsRef.current.length - 1) {
      setDeadlineAt(null);
      setPhase("results");
    } else {
      setCurrentIndex((i) => i + 1);
      setSelectedAnswer(null);
      setIsAnswered(false);
      setTimeLeft(TIME_PER_QUESTION);
      setDeadlineAt(Date.now() + TIME_PER_QUESTION * 1000);
    }
  }

  function handleOptionClick(option: DailyPracticeOption) {
    if (isAnsweredRef.current) return;
    setIsAnswered(true);
    setSelectedAnswer(option.text);

    const q = questionsRef.current[currentIndexRef.current];
    if (!q) return;

    if (option.correct) {
      setScore((s) => s + 1);
      if (q.type === "VOCABULARY" && q.wordId) {
        correctWordIdsRef.current.push(q.wordId);
      } else if (q.type === "GRAMMAR" && q.questionId) {
        correctQuestionIdsRef.current.push(q.questionId);
      }
    } else {
      if (q.type === "VOCABULARY" && q.wordId) {
        incorrectWordIdsRef.current.push(q.wordId);
      } else if (q.type === "GRAMMAR" && q.questionId) {
        incorrectQuestionIdsRef.current.push(q.questionId);
      }
      const answer = q.options.find((o) => o.correct)?.text ?? "";
      setIncorrectAnswers((prev) => [
        ...prev,
        { question: q, correctAnswer: answer, userAnswer: option.text },
      ]);
    }
  }

  useEffect(() => {
    if (phase !== "quiz" || isAnswered || timeLeft < 0) return;
    const deadline = deadlineAt;
    if (deadline == null) return;
    const timer = setInterval(() => {
      setTimeLeft(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));
    }, 1000);
    return () => clearInterval(timer);
  }, [phase, isAnswered, deadlineAt, timeLeft, currentIndex]);

  useEffect(() => {
    if (phase === "quiz" && !isAnsweredRef.current && timeLeft === 0) {
      const idx = currentIndexRef.current;
      const q = questionsRef.current[idx];
      if (q) {
        setIsAnswered(true);
        setSelectedAnswer(null);
        if (q.type === "VOCABULARY" && q.wordId) {
          incorrectWordIdsRef.current.push(q.wordId);
        } else if (q.type === "GRAMMAR" && q.questionId) {
          incorrectQuestionIdsRef.current.push(q.questionId);
        }
        const answer = q.options.find((o) => o.correct)?.text ?? "";
        setIncorrectAnswers((prev) => [
          ...prev,
          { question: q, correctAnswer: answer, userAnswer: "Time's up!" },
        ]);
      }
    }
  }, [timeLeft, phase]);

  const savedRef = useRef(false);
  useEffect(() => {
    if (phase !== "results" || savedRef.current) return;
    savedRef.current = true;

    const total = questionsRef.current.length || 10;
    const finalScore = score;
    const percentage = Math.round((finalScore / total) * 100);
    const started = startedAtRef.current;
    const timeTotalQuiz =
      started != null ? Math.round((Date.now() - started) / 1000) : 200;
    const clientDate = fmtDate(new Date());

    void (async () => {
      try {
        const res = await fetch("/api/v1/quiz/daily", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            clientId: newClientId(),
            clientDate,
            correctAnswers: finalScore,
            scoreInPercent: percentage,
            totalScore: finalScore,
            timeTotalQuiz,
            correctWordIds: [...new Set(correctWordIdsRef.current)],
            incorrectWordIds: [...new Set(incorrectWordIdsRef.current)],
            correctQuestionIds: [...new Set(correctQuestionIdsRef.current)],
            incorrectQuestionIds: [...new Set(incorrectQuestionIdsRef.current)],
            levels: ["A1", "B1"],
          }),
        });

        if (res.ok) {
          const body = await res.json();
          if (body.streak !== undefined) {
            setStreak(body.streak);
          }
          if (typeof window !== "undefined") {
            window.dispatchEvent(new Event("activity-changed"));
          }
        }
      } catch (err) {
        console.error("Failed to save daily practice:", err);
      }
    })();
  }, [phase, score]);

  return (
    <div className="mx-auto w-full max-w-[480px] md:max-w-[920px] lg:max-w-[1080px] px-4 md:px-9 lg:px-11 pt-2 pb-4">
      {phase === "loading" && (
        <div className={cn(CARD, "p-8 text-center mt-2")}>
          <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
            <Flame className="size-6 fill-amber-500 text-amber-500 animate-pulse" />
          </div>
          <h3 className="mt-4 text-base font-semibold text-foreground">
            {t("দৈনিক অনুশীলন প্রস্তুত হচ্ছে…", "Preparing Daily Practice…")}
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            {t(
              "১০টি ব্যক্তিগত প্রশ্ন লোড করা হচ্ছে",
              "Loading 10 personalized questions based on your profile"
            )}
          </p>
          <div className="relative mx-auto mt-5 h-1.5 w-48 overflow-hidden rounded-full bg-muted">
            <div className="h-full w-2/3 animate-[pulse_1.2s_ease-in-out_infinite] rounded-full bg-primary" />
          </div>
        </div>
      )}

      {phase === "error" && (
        <DailyStateCard
          icon={<CircleAlert className="size-5 text-rose-500" />}
          title={t("অনুশীলন লোড করা যায়নি", "Couldn't load Daily Practice")}
          desc={t(
            "আপনার ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।",
            "Check your internet connection and try again."
          )}
          actionLabel={t("আবার চেষ্টা করুন", "Try again")}
          onAction={() => {
            setPhase("loading");
            window.location.reload();
          }}
        />
      )}

      {phase === "completed" && (
        <DailyCompletedView
          streak={streak}
          todayResult={todayResult}
          nextResetSeconds={nextResetSeconds}
        />
      )}

      {phase === "intro" && (
        <DailyIntro
          streak={streak}
          isGoogleAuth={isGoogleAuth}
          onStart={handleStart}
        />
      )}

      {phase === "quiz" && questions[currentIndex] && (
        <DailyQuizView
          question={questions[currentIndex]}
          currentIndex={currentIndex}
          totalQuestions={questions.length}
          score={score}
          streak={streak}
          timeLeft={timeLeft}
          selectedAnswer={selectedAnswer}
          isAnswered={isAnswered}
          exitOpen={exitOpen}
          onExitOpenChange={setExitOpen}
          onExitConfirm={() => setPhase("intro")}
          onOptionClick={handleOptionClick}
          onNext={handleNext}
        />
      )}

      {phase === "results" && (
        <DailyResultsView
          score={score}
          total={questions.length}
          streak={streak}
          incorrectAnswers={incorrectAnswers}
        />
      )}
    </div>
  );
}

function DailyIntro({
  streak,
  isGoogleAuth,
  onStart,
}: {
  streak: number;
  isGoogleAuth: boolean;
  onStart: () => void;
}) {
  const t = useT();

  const specs = [
    {
      icon: BookOpen,
      iconClassName: "bg-sky-500/15 text-sky-600 dark:text-sky-400",
      title: t("১০টি ব্যক্তিগত প্রশ্ন", "10 Personalized Questions"),
      subtitle: t(
        "৫টি ভোকাবুলারি এবং ৫টি গ্রামার প্রশ্ন",
        "5 Vocabulary + 5 Grammar questions"
      ),
    },
    {
      icon: Timer,
      iconClassName: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
      title: t("প্রতি প্রশ্নে ২০ সেকেন্ড", "20 Seconds Per Question"),
      subtitle: t(
        "দ্রুত সমাধান করুন এবং স্ট্রিক ধরে রাখুন",
        "Fast blitz pace to sharpen instant recall"
      ),
    },
    {
      icon: CalendarCheck,
      iconClassName: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
      title: t("প্রতিদিন ১ বার সুযোগ", "1 Session Per Day"),
      subtitle: t("প্রতি ২৪ ঘণ্টায় একবার আনলক হয়", "Unlocks once every 24 hours"),
    },
    {
      icon: Layers,
      iconClassName: "bg-violet-500/15 text-violet-600 dark:text-violet-400",
      title: t("স্মার্ট সিলেকশন", "Smart Selection"),
      subtitle: t(
        "আপনার দুর্বল শব্দ ও ভুলগুলোকে অগ্রাধিকার দেওয়া হয়",
        "Weak words and past mistakes are prioritized"
      ),
    },
  ];

  return (
    <div>
      {streak > 0 && (
        <div className="mb-3 flex items-center gap-2 px-0.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-600 dark:text-amber-300">
            <Flame className="size-3.5 fill-amber-500 text-amber-500" />
            {t(`বর্তমান স্ট্রিক: ${streak} দিন`, `Current Streak: ${streak}d`)}
          </span>
        </div>
      )}

      <div className={cn(SECTION_H, "mt-1")}>{t("সেশন বিবরণ", "Session Details")}</div>
      <div className={cn(CARD, "divide-y divide-border/50")}>
        {specs.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="flex items-center gap-3 px-4 py-3 min-h-[56px]"
            >
              <span
                className={cn(
                  "flex size-[34px] shrink-0 items-center justify-center rounded-[9px]",
                  item.iconClassName
                )}
              >
                <Icon className="size-[18px]" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[15.5px] font-semibold leading-snug text-foreground">
                  {item.title}
                </p>
                <p className="text-[13px] text-muted-foreground mt-0.5">
                  {item.subtitle}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {!isGoogleAuth && (
        <div
          className={cn(
            CARD,
            "mt-4 flex items-center gap-3 px-4 py-3 text-[13px] text-amber-700 dark:text-amber-300"
          )}
        >
          <GoogleIcon className="size-4 shrink-0" />
          <span>
            {t(
              "ব্যক্তিগত দৈনিক অনুশীলন ও স্ট্রিক রক্ষার জন্য গুগল সাইন-ইন প্রয়োজন।",
              "Google sign-in is required for Personalized Daily Practice and streak tracking."
            )}
          </span>
        </div>
      )}

      <div className="mt-5 space-y-3">
        <button
          type="button"
          onClick={onStart}
          className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-primary px-6 text-[15.5px] font-semibold text-primary-foreground shadow-xs transition-all hover:bg-primary/90 active:scale-[0.98]"
        >
          <span>{t("অনুশীলন শুরু করুন", "Start Daily Practice")}</span>
          <ArrowRight className="size-4" />
        </button>

        <div className="text-center">
          <Link
            href="/quiz"
            className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors py-1"
          >
            <ArrowLeft className="size-3.5" />
            <span>{t("সব কুইজে ফিরুন", "All Quizzes")}</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

function DailyQuizView({
  question,
  currentIndex,
  totalQuestions,
  score,
  streak,
  timeLeft,
  selectedAnswer,
  isAnswered,
  exitOpen,
  onExitOpenChange,
  onExitConfirm,
  onOptionClick,
  onNext,
}: {
  question: DailyPracticeQuestion;
  currentIndex: number;
  totalQuestions: number;
  score: number;
  streak: number;
  timeLeft: number;
  selectedAnswer: string | null;
  isAnswered: boolean;
  exitOpen: boolean;
  onExitOpenChange: (open: boolean) => void;
  onExitConfirm: () => void;
  onOptionClick: (option: DailyPracticeOption) => void;
  onNext: () => void;
}) {
  const t = useT();
  const progress = ((currentIndex + 1) / totalQuestions) * 100;
  const letters = ["A", "B", "C", "D"];
  const isVocab = question.type === "VOCABULARY";

  return (
    <div className="space-y-4 pt-1">
      {/* Top HUD */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onExitOpenChange(true)}
            className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-muted/80 cursor-pointer"
          >
            <X className="size-3.5" />
            {t("প্রস্থান", "Exit")}
          </button>
          <span className="rounded-full bg-card border border-border/60 px-3 py-1 text-xs font-bold tabular-nums text-foreground">
            {currentIndex + 1} / {totalQuestions}
          </span>
          <span className="hidden sm:inline-block rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
            {isVocab ? t("ভোকাবুলারি", "Vocabulary") : t("গ্রামার", "Grammar")} ·{" "}
            {question.category}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {streak > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-600 dark:text-amber-300">
              <Flame className="size-3 fill-amber-500 text-amber-500" />
              {streak}d
            </span>
          )}
          <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-semibold tabular-nums text-muted-foreground">
            {score} pts
          </span>
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold tabular-nums",
              timeLeft <= 5 && !isAnswered
                ? "bg-rose-500/15 text-rose-600 dark:text-rose-400 animate-pulse"
                : "bg-primary/15 text-primary"
            )}
          >
            <Timer className="size-3.5" />
            {timeLeft}s
          </span>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary transition-all duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Question Card */}
      <div className={cn(CARD, "p-4 sm:p-5")}>
        <p className="text-[11.5px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
          {isVocab ? t("ভোকাবুলারি", "Vocabulary") : t("গ্রামার", "Grammar")} ·{" "}
          {question.category}
        </p>
        <h2 className="text-[17px] sm:text-[19px] font-semibold leading-snug text-foreground">
          {question.questionText}
        </h2>
      </div>

      {/* Options Grouped List */}
      <div className={cn(CARD, "divide-y divide-border/50")}>
        {question.options.map((option, i) => {
          const isSelected = selectedAnswer === option.text;
          const isCorrectOption = option.correct;
          const isWrongPick = isSelected && !isCorrectOption;

          return (
            <button
              key={i}
              type="button"
              onClick={() => onOptionClick(option)}
              disabled={isAnswered}
              className={cn(
                "flex min-h-[56px] w-full items-center gap-3 px-4 py-3 text-left transition-colors cursor-pointer disabled:cursor-default",
                !isAnswered && "hover:bg-muted/50 active:bg-muted",
                isAnswered &&
                  isCorrectOption &&
                  "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
                isAnswered &&
                  isWrongPick &&
                  "bg-rose-500/12 text-rose-700 dark:text-rose-300",
                isAnswered && !isCorrectOption && !isWrongPick && "opacity-45"
              )}
            >
              <span
                className={cn(
                  "flex size-7 shrink-0 items-center justify-center rounded-[9px] font-mono text-xs font-bold",
                  isAnswered
                    ? isCorrectOption
                      ? "bg-emerald-500 text-white"
                      : isWrongPick
                        ? "bg-rose-500 text-white"
                        : "bg-muted text-muted-foreground"
                    : "bg-muted text-foreground"
                )}
              >
                {isAnswered && (isCorrectOption || isWrongPick) ? (
                  isCorrectOption ? (
                    <Check className="size-3.5 stroke-[3]" />
                  ) : (
                    <X className="size-3.5 stroke-[3]" />
                  )
                ) : (
                  letters[i] ?? ""
                )}
              </span>

              <span className="flex-1 text-[15px] font-medium leading-relaxed">
                {option.text}
              </span>

              {!isAnswered && (
                <ChevronRight className="size-4 shrink-0 text-muted-foreground/50" />
              )}
            </button>
          );
        })}
      </div>

      {/* Explanation */}
      {isAnswered && question.explanation && (
        <div
          className={cn(
            CARD,
            "px-4 py-3 text-[13.5px] leading-relaxed text-foreground"
          )}
        >
          <span className="font-semibold text-primary mr-1.5">
            {t("ব্যাখ্যা:", "Note:")}
          </span>
          <span dangerouslySetInnerHTML={{ __html: question.explanation }} />
        </div>
      )}

      {/* Next Question Bar */}
      {isAnswered && (
        <div className="flex items-center justify-between gap-3 pt-1">
          <span className="text-xs font-medium text-muted-foreground">
            {selectedAnswer
              ? question.options.find((o) => o.text === selectedAnswer)?.correct
                ? t("সঠিক উত্তর!", "Correct Answer!")
                : t("ভুল উত্তর, রিভিউ তালিকায় যোগ", "Incorrect, logged to review")
              : t("সময় শেষ!", "Time's up!")}
          </span>

          <button
            type="button"
            onClick={onNext}
            className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-xs transition-all hover:bg-primary/90 active:scale-[0.98]"
          >
            <span>
              {currentIndex >= totalQuestions - 1
                ? t("ফলাফল দেখুন", "See Results")
                : t("পরবর্তী প্রশ্ন", "Next Question")}
            </span>
            <ArrowRight className="size-4" />
          </button>
        </div>
      )}

      <ConfirmDialog
        open={exitOpen}
        onOpenChange={onExitOpenChange}
        variant="warning"
        title={t("কুইজটি ছেড়ে যাবেন?", "Exit Daily Practice?")}
        description={t(
          "আপনার চলমান অগ্রগতি সংরক্ষিত হবে না। আপনি কি নিশ্চিতভাবে প্রস্থান করতে চান?",
          "Your session progress won't be saved. Are you sure you want to exit?"
        )}
        confirmText={t("প্রস্থান করুন", "Exit")}
        cancelText={t("চালিয়ে যান", "Keep going")}
        onConfirm={onExitConfirm}
      />
    </div>
  );
}

function DailyResultsView({
  score,
  total,
  streak,
  incorrectAnswers,
}: {
  score: number;
  total: number;
  streak: number;
  incorrectAnswers: IncorrectRecord[];
}) {
  const t = useT();
  const percentage = total > 0 ? Math.round((score / total) * 100) : 0;

  return (
    <div>
      <div className={cn(SECTION_H, "mt-1")}>{t("ফলাফল", "Summary")}</div>
      <div className={cn(CARD, "divide-y divide-border/50")}>
        <div className="px-4 py-3">
          <small className="block text-[12.5px] text-muted-foreground">
            {t("স্কোর", "Score")}
          </small>
          <div className="text-2xl font-bold tabular-nums text-foreground">
            {percentage}%
          </div>
        </div>
        <div className="px-4 py-3">
          <small className="block text-[12.5px] text-muted-foreground">
            {t("সঠিক উত্তর", "Correct Answers")}
          </small>
          <div className="text-[15.5px] font-semibold">
            {score} / {total}
          </div>
        </div>
        <div className="px-4 py-3">
          <small className="block text-[12.5px] text-muted-foreground">
            {t("স্ট্রিক", "Streak")}
          </small>
          <div className="flex items-center gap-1.5 text-[15.5px] font-semibold text-amber-600 dark:text-amber-400">
            <Flame className="size-4 fill-amber-500 text-amber-500" />
            {streak > 0 ? `${streak}d` : "1d"}
          </div>
        </div>
      </div>

      {incorrectAnswers.length > 0 && (
        <>
          <div className={SECTION_H}>
            {t("ভুল উত্তর পর্যালোচনা", "Review Mistakes")} ({incorrectAnswers.length})
          </div>
          <div className={cn(CARD, "divide-y divide-border/50")}>
            {incorrectAnswers.map((item, idx) => (
              <div key={idx} className="px-4 py-3 space-y-1.5">
                <p className="text-[15px] font-semibold text-foreground">
                  {item.question.questionText}
                </p>
                <p className="text-xs text-rose-600 dark:text-rose-400">
                  {t("আপনার উত্তর:", "Your answer:")} {item.userAnswer}
                </p>
                <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  {t("সঠিক উত্তর:", "Correct answer:")} {item.correctAnswer}
                </p>
                {item.question.explanation ? (
                  <p
                    className="text-xs text-muted-foreground pt-0.5"
                    dangerouslySetInnerHTML={{
                      __html: item.question.explanation,
                    }}
                  />
                ) : null}
              </div>
            ))}
          </div>
        </>
      )}

      <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
        <Link
          href="/dashboard"
          className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-primary px-6 text-[15px] font-semibold text-primary-foreground shadow-xs transition-all hover:bg-primary/90 active:scale-[0.98]"
        >
          <span>{t("ড্যাশবোর্ডে ফিরুন", "Go to Dashboard")}</span>
          <ArrowRight className="size-4" />
        </Link>

        <Link
          href="/quiz"
          className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-muted px-6 text-[15px] font-semibold text-foreground transition-all hover:bg-muted/80 active:scale-[0.98]"
        >
          <ArrowLeft className="size-4" />
          <span>{t("সব কুইজ", "All Quizzes")}</span>
        </Link>
      </div>
    </div>
  );
}

function DailyCompletedView({
  streak,
  todayResult,
  nextResetSeconds,
}: {
  streak: number;
  todayResult: {
    scoreInPercent: number;
    correctAnswers: number;
    questionCount: number;
    timeTotalQuiz: number;
  } | null;
  nextResetSeconds: number;
}) {
  const t = useT();

  const [countdown, setCountdown] = useState({
    hours: 0,
    minutes: 0,
    seconds: 0,
  });
  useEffect(() => {
    let s = nextResetSeconds;
    const updateCountdown = () => {
      const h = Math.floor(s / 3600);
      const m = Math.floor((s % 3600) / 60);
      const sec = s % 60;
      setCountdown({ hours: h, minutes: m, seconds: sec });
    };
    updateCountdown();

    const interval = setInterval(() => {
      s = Math.max(0, s - 1);
      updateCountdown();
    }, 1000);
    return () => clearInterval(interval);
  }, [nextResetSeconds]);

  return (
    <div>
      <div className={cn(CARD, "p-5 text-center mt-2")}>
        <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
          <Flame className="size-6 fill-amber-500 text-amber-500" />
        </div>
        <h3 className="mt-3 text-lg font-bold text-foreground">
          {t("আজকের অনুশীলন সম্পন্ন!", "Today's Practice Completed!")}
        </h3>
        <p className="mt-1 text-xs text-muted-foreground">
          {t(
            "আপনি আজকের ১০টি প্রশ্ন শেষ করেছেন। আপনার স্ট্রিক সচল রয়েছে!",
            "You have finished today's 10 questions. Your streak is protected!"
          )}
        </p>

        <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3.5 py-1 text-xs font-bold text-amber-700 dark:text-amber-300">
          <Flame className="size-3.5 fill-amber-500 text-amber-500" />
          <span>
            {streak > 0
              ? t(
                  `বর্তমান স্ট্রিক: ${streak} দিন`,
                  `Current Streak: ${streak} Day${streak > 1 ? "s" : ""}`
                )
              : t("স্ট্রিক শুরু হয়েছে: ১ দিন", "Streak Started: 1 Day")}
          </span>
        </div>
      </div>

      {todayResult && (
        <>
          <div className={SECTION_H}>{t("আজকের স্কোর", "Today's Score")}</div>
          <div className={cn(CARD, "divide-y divide-border/50")}>
            <div className="px-4 py-3 flex items-center justify-between">
              <span className="text-sm text-muted-foreground">
                {t("ফলাফল", "Score")}
              </span>
              <span className="text-lg font-bold tabular-nums text-foreground">
                {todayResult.scoreInPercent}%
              </span>
            </div>
            <div className="px-4 py-3 flex items-center justify-between">
              <span className="text-sm text-muted-foreground">
                {t("সঠিক উত্তর", "Correct")}
              </span>
              <span className="text-sm font-semibold tabular-nums text-foreground">
                {todayResult.correctAnswers} / {todayResult.questionCount} (
                {todayResult.timeTotalQuiz}s)
              </span>
            </div>
          </div>
        </>
      )}

      <div className={SECTION_H}>
        {t("পরবর্তী অনুশীলন", "Next Practice")}
      </div>
      <div className={cn(CARD, "px-4 py-4 text-center")}>
        <div className="flex items-center justify-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
          <Clock className="size-3.5" />
          <span>
            {t("পরবর্তী অনুশীলন আনলক হবে", "Next Practice Unlocks In")}
          </span>
        </div>
        <p className="mt-1.5 font-mono text-xl font-bold tabular-nums text-foreground">
          {String(countdown.hours).padStart(2, "0")}h :{" "}
          {String(countdown.minutes).padStart(2, "0")}m :{" "}
          {String(countdown.seconds).padStart(2, "0")}s
        </p>
      </div>

      <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
        <Link
          href="/dashboard"
          className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-primary px-6 text-[15px] font-semibold text-primary-foreground shadow-xs transition-all hover:bg-primary/90 active:scale-[0.98]"
        >
          <span>{t("ড্যাশবোর্ডে যান", "Go to Dashboard")}</span>
          <ArrowRight className="size-4" />
        </Link>
        <Link
          href="/quiz/quick"
          className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-muted px-6 text-[15px] font-semibold text-foreground transition-all hover:bg-muted/80 active:scale-[0.98]"
        >
          <span>{t("কুইক কুইজ খেলুন", "Play Quick Quiz")}</span>
        </Link>
      </div>
    </div>
  );
}

function DailyStateCard({
  icon,
  title,
  desc,
  actionLabel,
  onAction,
}: {
  icon: ReactNode;
  title: string;
  desc: string;
  actionLabel: string;
  onAction: () => void;
}) {
  return (
    <div className={cn(CARD, "p-6 text-center mt-2")}>
      <div className="inline-flex size-11 items-center justify-center rounded-xl bg-muted">
        {icon}
      </div>
      <h3 className="mt-3.5 text-base font-semibold text-foreground">
        {title}
      </h3>
      <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
        {desc}
      </p>
      <div className="mt-5">
        <button
          type="button"
          onClick={onAction}
          className="cursor-pointer rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90 active:scale-[0.98]"
        >
          {actionLabel}
        </button>
      </div>
    </div>
  );
}
