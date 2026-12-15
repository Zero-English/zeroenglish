"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { useT } from "@/components/language-provider";
import { useQuizChrome } from "@/lib/quiz-chrome";
import { useAuthStore } from "@/lib/auth-store";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { requestLogin } from "@/lib/login-required";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  CircleAlert,
  ListOrdered,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Timer,
  X,
  Zap,
} from "lucide-react";

export interface QuickQuizQuestion {
  id: number;
  quizType: string;
  questionText: string;
  options: string[];
  difficultyLevel: string;
  answer: string;
  explanation?: string;
}

type Difficulty = "EASY" | "MEDIUM" | "HARD";
type Phase = "intro" | "loading" | "error" | "empty" | "quiz" | "results";

interface PlayOption {
  text: string;
  correct: boolean;
}

interface PlayQuestion {
  id: number;
  questionText: string;
  difficultyLevel: string;
  quizType: string;
  options: PlayOption[];
}

interface IncorrectRecord {
  question: QuickQuizQuestion;
  correctAnswer: string;
  userAnswer: string;
}

const QUICK_QUANTITY = 20;
const QUICK_TIME_PER_QUESTION = 20;

const CARD =
  "rounded-[20px] border border-border/60 bg-card shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden";
const SECTION_H =
  "text-[12.5px] font-semibold uppercase tracking-[0.05em] text-muted-foreground mx-4 mt-5 mb-2";

const DIFFICULTY_TO_LEVEL: Record<Difficulty, string> = {
  EASY: "A1",
  MEDIUM: "B1",
  HARD: "C1",
};

function shuffleArray<T>(arr: T[]): T[] {
  const shuffled = [...arr];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

function newClientId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `qq-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function requestQuizFullscreen(): void {
  if (
    typeof document !== "undefined" &&
    document.fullscreenEnabled &&
    !document.fullscreenElement
  ) {
    void document.documentElement.requestFullscreen().catch(() => {});
  }
}

function exitQuizFullscreen(): void {
  if (typeof document !== "undefined" && document.fullscreenElement) {
    void document.exitFullscreen().catch(() => {});
  }
}

function toPlayQuestion(q: QuickQuizQuestion): PlayQuestion {
  return {
    id: q.id,
    questionText: q.questionText,
    difficultyLevel: q.difficultyLevel,
    quizType: q.quizType,
    options: shuffleArray([
      { text: q.answer, correct: true },
      ...shuffleArray(q.options.filter((o) => o !== q.answer)).map((o) => ({
        text: o,
        correct: false,
      })),
    ]),
  };
}

async function saveQuickQuizResultToDb(args: {
  userId: number | null;
  clientId: string;
  questionCount: number;
  levels: string[];
  timePerQuestion: number;
  timeTotalQuiz: number;
  correctAnswers: number;
  scoreInPercent: number;
  totalScore: number;
  correctQuestionIds: number[];
  incorrectQuestionIds: number[];
}): Promise<boolean> {
  if (args.userId == null) return false;
  try {
    const res = await fetch("/api/v1/quiz/results", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      keepalive: true,
      body: JSON.stringify({
        clientId: args.clientId,
        title: "Quick Quiz",
        mode: "PRACTICE",
        quizType: "MIXED",
        questionCount: args.questionCount,
        levels: args.levels,
        timePerQuestion: args.timePerQuestion,
        timeTotalQuiz: args.timeTotalQuiz,
        scheduleEnabled: false,
        correctAnswers: args.correctAnswers,
        scoreInPercent: args.scoreInPercent,
        totalScore: args.totalScore,
        correctQuestionIds: args.correctQuestionIds,
        incorrectQuestionIds: args.incorrectQuestionIds,
      }),
    });
    if (!res.ok) return false;
    const body = (await res.json()) as { success?: boolean };
    if (!body.success) return false;
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("activity-changed"));
    }
    return true;
  } catch {
    return false;
  }
}

export function QuickQuizClient() {
  const t = useT();
  const userId = useAuthStore((s) => s.userId);

  const [phase, setPhase] = useState<Phase>("intro");
  const [quizQuestions, setQuizQuestions] = useState<PlayQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  const [deadlineAt, setDeadlineAt] = useState<number | null>(null);
  const [incorrectAnswers, setIncorrectAnswers] = useState<IncorrectRecord[]>([]);
  const [exitOpen, setExitOpen] = useState(false);

  const isAnsweredRef = useRef(false);
  const quizQuestionsRef = useRef<PlayQuestion[]>([]);
  const currentIndexRef = useRef(0);
  const startedAtRef = useRef<number | null>(null);
  const correctQuestionIdsRef = useRef<number[]>([]);

  useEffect(() => {
    isAnsweredRef.current = isAnswered;
  }, [isAnswered]);
  useEffect(() => {
    quizQuestionsRef.current = quizQuestions;
  }, [quizQuestions]);
  useEffect(() => {
    currentIndexRef.current = currentIndex;
  }, [currentIndex]);

  const setQuizChromeHidden = useQuizChrome((s) => s.setHidden);
  useEffect(() => {
    const active = phase === "quiz";
    setQuizChromeHidden(active);
    if (active) {
      requestQuizFullscreen();
    } else {
      exitQuizFullscreen();
    }
    return () => setQuizChromeHidden(false);
  }, [phase, setQuizChromeHidden]);

  const [starting, setStarting] = useState(false);

  const handleStart = useCallback(async () => {
    if (starting) return;
    if (requestLogin()) return;
    setStarting(true);
    setPhase("loading");
    try {
      const res = await fetch(`/api/v1/quiz/quick?limit=${QUICK_QUANTITY}`, {
        cache: "no-store",
      });
      const json = (await res.json()) as {
        data?: QuickQuizQuestion[];
        success?: boolean;
      };
      if (!res.ok || !json.success || !Array.isArray(json.data)) {
        setPhase("error");
        return;
      }
      const picked = shuffleArray(json.data).slice(0, QUICK_QUANTITY);
      if (picked.length === 0) {
        setPhase("empty");
        return;
      }
      const playQuestions = picked.map((q) => toPlayQuestion(q));
      const now = Date.now();
      setQuizQuestions(playQuestions);
      setCurrentIndex(0);
      setScore(0);
      setIncorrectAnswers([]);
      correctQuestionIdsRef.current = [];
      setSelectedAnswer(null);
      setIsAnswered(false);
      setTimeLeft(QUICK_TIME_PER_QUESTION);
      setDeadlineAt(now + QUICK_TIME_PER_QUESTION * 1000);
      startedAtRef.current = now;
      setPhase("quiz");
      requestQuizFullscreen();
    } catch {
      setPhase("error");
    } finally {
      setStarting(false);
    }
  }, [starting]);

  function handleOptionClick(option: PlayOption) {
    if (isAnsweredRef.current) return;
    setIsAnswered(true);
    setSelectedAnswer(option.text);
    if (option.correct) {
      setScore((s) => s + 1);
      const q = quizQuestionsRef.current[currentIndexRef.current];
      if (q) correctQuestionIdsRef.current.push(q.id);
    } else {
      const idx = currentIndexRef.current;
      const q = quizQuestionsRef.current[idx];
      if (q) {
        const source: QuickQuizQuestion = {
          id: q.id,
          quizType: q.quizType,
          questionText: q.questionText,
          difficultyLevel: q.difficultyLevel,
          options: q.options.map((o) => o.text),
          answer: q.options.find((o) => o.correct)?.text ?? "",
        };
        setIncorrectAnswers((prev) => [
          ...prev,
          {
            question: source,
            correctAnswer: source.answer,
            userAnswer: option.text,
          },
        ]);
      }
    }
  }

  function handleNext() {
    if (currentIndex >= quizQuestions.length - 1) {
      setDeadlineAt(null);
      setPhase("results");
    } else {
      setCurrentIndex((i) => i + 1);
      setSelectedAnswer(null);
      setIsAnswered(false);
      setTimeLeft(QUICK_TIME_PER_QUESTION);
      setDeadlineAt(Date.now() + QUICK_TIME_PER_QUESTION * 1000);
    }
  }

  function handleRestart() {
    setQuizQuestions([]);
    setCurrentIndex(0);
    setScore(0);
    setSelectedAnswer(null);
    setIsAnswered(false);
    setTimeLeft(0);
    setDeadlineAt(null);
    setIncorrectAnswers([]);
    startedAtRef.current = null;
    setPhase("intro");
  }

  useEffect(() => {
    if (phase !== "quiz" || isAnswered || timeLeft < 0) return;
    const deadline = deadlineAt;
    if (deadline == null) return;
    const timer = setInterval(() => {
      setTimeLeft(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));
    }, 1000);
    return () => clearInterval(timer);
  }, [phase, isAnswered, currentIndex, deadlineAt, timeLeft]);

  useEffect(() => {
    if (phase === "quiz" && !isAnsweredRef.current && timeLeft === 0) {
      const idx = currentIndexRef.current;
      const q = quizQuestionsRef.current[idx];
      if (q) {
        const source: QuickQuizQuestion = {
          id: q.id,
          quizType: q.quizType,
          questionText: q.questionText,
          difficultyLevel: q.difficultyLevel,
          options: q.options.map((o) => o.text),
          answer: q.options.find((o) => o.correct)?.text ?? "",
        };
        setIsAnswered(true);
        setSelectedAnswer(null);
        setIncorrectAnswers((prev) => [
          ...prev,
          {
            question: source,
            correctAnswer: source.answer,
            userAnswer: "Time's up!",
          },
        ]);
      } else {
        setIsAnswered(true);
        setSelectedAnswer(null);
      }
    }
  }, [timeLeft, phase]);

  const savedRef = useRef(false);
  useEffect(() => {
    if (phase !== "results" || savedRef.current) return;
    savedRef.current = true;
    const total = quizQuestionsRef.current.length;
    const finalScore = score;
    const percentage = total > 0 ? Math.round((finalScore / total) * 100) : 0;
    const levels = Array.from(
      new Set(
        quizQuestionsRef.current
          .map((q) => DIFFICULTY_TO_LEVEL[q.difficultyLevel as Difficulty])
          .filter(Boolean)
      )
    );
    const started = startedAtRef.current;
    const timeTotalQuiz =
      started != null
        ? Math.round((Date.now() - started) / 1000)
        : total * QUICK_TIME_PER_QUESTION;
    void saveQuickQuizResultToDb({
      userId,
      clientId: newClientId(),
      questionCount: total,
      levels,
      timePerQuestion: QUICK_TIME_PER_QUESTION,
      timeTotalQuiz,
      correctAnswers: finalScore,
      scoreInPercent: percentage,
      totalScore: finalScore,
      correctQuestionIds: [...new Set(correctQuestionIdsRef.current)],
      incorrectQuestionIds: incorrectAnswers.map((r) => r.question.id),
    });
  }, [phase, userId, score, incorrectAnswers]);

  useEffect(() => {
    if (phase !== "results") savedRef.current = false;
  }, [phase]);

  return (
    <div className="mx-auto w-full max-w-[480px] md:max-w-[920px] lg:max-w-[1080px] px-4 md:px-9 lg:px-11 pt-2 pb-4">
      {phase === "intro" && (
        <QuickIntro starting={starting} onStart={handleStart} />
      )}

      {phase === "loading" && (
        <div className={cn(CARD, "p-8 text-center mt-2")}>
          <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-600 dark:text-rose-400">
            <Zap className="size-6 animate-pulse" />
          </div>
          <h3 className="mt-4 text-base font-semibold text-foreground">
            {t("কুইক কুইজ লোড হচ্ছে…", "Loading Quick Quiz…")}
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            {t(
              "এলোমেলো ২০টি প্রশ্ন তৈরি করা হচ্ছে",
              "Picking 20 rapid mixed questions"
            )}
          </p>
          <div className="relative mx-auto mt-5 h-1.5 w-48 overflow-hidden rounded-full bg-muted">
            <div className="h-full w-2/3 animate-[pulse_1.2s_ease-in-out_infinite] rounded-full bg-primary" />
          </div>
        </div>
      )}

      {phase === "error" && (
        <QuickStateCard
          icon={<CircleAlert className="size-5 text-rose-500" />}
          title={t("প্রশ্ন লোড করা যায়নি", "Couldn't load questions")}
          desc={t(
            "আপনার ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।",
            "Check your connection and try again."
          )}
          actionLabel={t("আবার চেষ্টা করুন", "Try again")}
          onAction={handleStart}
        />
      )}

      {phase === "empty" && (
        <QuickStateCard
          icon={<ShieldAlert className="size-5 text-amber-500" />}
          title={t("কোনো প্রশ্ন পাওয়া যায়নি", "No questions found")}
          desc={t(
            "এই মুহূর্তে কোনো প্রশ্ন উপলব্ধ নেই। কিছুক্ষণ পর আবার চেষ্টা করুন।",
            "No questions are available right now. Please try again later."
          )}
          actionLabel={t("ফিরে যান", "Go back")}
          onAction={() => setPhase("intro")}
        />
      )}

      {phase === "quiz" && quizQuestions[currentIndex] && (
        <QuickQuizView
          question={quizQuestions[currentIndex]}
          currentIndex={currentIndex}
          totalQuestions={quizQuestions.length}
          score={score}
          timeLeft={timeLeft}
          selectedAnswer={selectedAnswer}
          isAnswered={isAnswered}
          exitOpen={exitOpen}
          onExitOpenChange={setExitOpen}
          onExitConfirm={handleRestart}
          onOptionClick={handleOptionClick}
          onNext={handleNext}
        />
      )}

      {phase === "results" && (
        <QuickResultsView
          score={score}
          total={quizQuestions.length}
          incorrectAnswers={incorrectAnswers}
          onRetry={handleRestart}
        />
      )}
    </div>
  );
}

function QuickIntro({
  starting,
  onStart,
}: {
  starting: boolean;
  onStart: () => void;
}) {
  const t = useT();

  const specs = [
    {
      icon: ListOrdered,
      iconClassName: "bg-sky-500/15 text-sky-600 dark:text-sky-400",
      title: t("২০টি এলোমেলো প্রশ্ন", "20 Mixed Questions"),
      subtitle: t(
        "গ্রামার ও শ্রেণি-ভিত্তিক টপিক থেকে নির্বাচিত",
        "Drawn from grammar and class-based topics"
      ),
    },
    {
      icon: Timer,
      iconClassName: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
      title: t("প্রতি প্রশ্নে ২০ সেকেন্ড", "20 Seconds Per Question"),
      subtitle: t(
        "তাৎক্ষণিক স্মরণ ও দ্রুতগতির অনুশীলন",
        "Fast-paced blitz mode for instant recall"
      ),
    },
    {
      icon: Sparkles,
      iconClassName: "bg-rose-500/15 text-rose-600 dark:text-rose-400",
      title: t("তাৎক্ষণিক ফলাফল", "Instant Review"),
      subtitle: t(
        "উত্তর দেওয়ার সাথে সাথেই সঠিক উত্তর ও রিভিউ",
        "Immediate answer feedback & mistake review"
      ),
    },
  ];

  return (
    <div>
      <div className={cn(SECTION_H, "mt-1")}>{t("কুইজ বিবরণ", "Quiz Details")}</div>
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

      <div className="mt-5 space-y-3">
        <button
          type="button"
          disabled={starting}
          onClick={onStart}
          className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-primary px-6 text-[15.5px] font-semibold text-primary-foreground shadow-xs transition-all hover:bg-primary/90 active:scale-[0.98] disabled:opacity-50"
        >
          <Zap className="size-4" />
          <span>
            {starting
              ? t("শুরু হচ্ছে…", "Starting…")
              : t("কুইক কুইজ শুরু করুন", "Start Quick Quiz")}
          </span>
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

function QuickQuizView({
  question,
  currentIndex,
  totalQuestions,
  score,
  timeLeft,
  selectedAnswer,
  isAnswered,
  exitOpen,
  onExitOpenChange,
  onExitConfirm,
  onOptionClick,
  onNext,
}: {
  question: PlayQuestion;
  currentIndex: number;
  totalQuestions: number;
  score: number;
  timeLeft: number;
  selectedAnswer: string | null;
  isAnswered: boolean;
  exitOpen: boolean;
  onExitOpenChange: (open: boolean) => void;
  onExitConfirm: () => void;
  onOptionClick: (option: PlayOption) => void;
  onNext: () => void;
}) {
  const t = useT();
  const progress = ((currentIndex + 1) / totalQuestions) * 100;
  const letters = ["A", "B", "C", "D"];

  return (
    <div className="space-y-4 pt-1">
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
            {question.quizType} · {question.difficultyLevel}
          </span>
        </div>

        <div className="flex items-center gap-2">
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

      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary transition-all duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className={cn(CARD, "p-4 sm:p-5")}>
        <p className="text-[11.5px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
          {question.quizType} · {question.difficultyLevel}
        </p>
        <h2 className="text-[17px] sm:text-[19px] font-semibold leading-snug text-foreground">
          {question.questionText}
        </h2>
      </div>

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

      {isAnswered && (
        <div className="flex items-center justify-between gap-3 pt-1">
          <span className="text-xs font-medium text-muted-foreground">
            {selectedAnswer
              ? question.options.find((o) => o.text === selectedAnswer)?.correct
                ? t("সঠিক উত্তর!", "Correct Answer!")
                : t("ভুল উত্তর", "Incorrect Answer")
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
        title={t("কুইজটি ছেড়ে যাবেন?", "Exit Quick Quiz?")}
        description={t(
          "আপনার চলমান অগ্রগতি সংরক্ষিত হবে না। আপনি কি নিশ্চিতভাবে প্রস্থান করতে চান?",
          "Your progress won't be saved. Are you sure you want to exit?"
        )}
        confirmText={t("প্রস্থান করুন", "Exit")}
        cancelText={t("চালিয়ে যান", "Keep going")}
        onConfirm={onExitConfirm}
      />
    </div>
  );
}

function QuickResultsView({
  score,
  total,
  incorrectAnswers,
  onRetry,
}: {
  score: number;
  total: number;
  incorrectAnswers: IncorrectRecord[];
  onRetry: () => void;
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
      </div>

      {incorrectAnswers.length > 0 && (
        <>
          <div className={SECTION_H}>
            {t("ভুল উত্তর পর্যালোচনা", "Review Mistakes")} (
            {incorrectAnswers.length})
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
              </div>
            ))}
          </div>
        </>
      )}

      <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
        <button
          type="button"
          onClick={onRetry}
          className="flex h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-primary px-6 text-[15px] font-semibold text-primary-foreground shadow-xs transition-all hover:bg-primary/90 active:scale-[0.98]"
        >
          <RotateCcw className="size-4" />
          <span>{t("আবার খেলুন", "Try Again")}</span>
        </button>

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

function QuickStateCard({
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
