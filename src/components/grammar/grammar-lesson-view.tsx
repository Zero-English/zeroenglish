"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import type { GrammarLesson, GrammarCategory } from "@/types/grammar";
import { cn } from "@/lib/utils";

interface GrammarLessonViewProps {
  lesson: GrammarLesson;
  category: GrammarCategory;
  nextLesson?: GrammarLesson | null;
}

export function GrammarLessonView({
  lesson,
  category,
  nextLesson,
}: GrammarLessonViewProps) {
  // Completion state
  const [isCompleted, setIsCompleted] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("zero_grammar_completed");
      if (saved) {
        const map = JSON.parse(saved);
        if (map[lesson.id]) setIsCompleted(true);
      }
    } catch (e) {
      console.error("Failed to read progress:", e);
    }
  }, [lesson.id]);

  const markComplete = () => {
    setIsCompleted(true);
    try {
      const saved = localStorage.getItem("zero_grammar_completed");
      const map = saved ? JSON.parse(saved) : {};
      map[lesson.id] = true;
      localStorage.setItem("zero_grammar_completed", JSON.stringify(map));
    } catch (e) {
      console.error("Failed to save progress:", e);
    }
  };

  // Interactive Quiz State
  const [quizActive, setQuizActive] = useState(false);
  const [quizQIndex, setQuizQIndex] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [quizLocked, setQuizLocked] = useState(false);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState(20);
  const [quizFinished, setQuizFinished] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const stopQuizTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => {
    if (quizActive && !quizLocked && !quizFinished) {
      stopQuizTimer();
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            stopQuizTimer();
            handlePickAnswer(-1); // auto-timeout
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => stopQuizTimer();
  }, [quizActive, quizLocked, quizFinished, quizQIndex]);

  const startQuiz = () => {
    stopQuizTimer();
    setQuizActive(true);
    setQuizQIndex(0);
    setQuizScore(0);
    setQuizLocked(false);
    setSelectedOption(null);
    setTimeLeft(20);
    setQuizFinished(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handlePickAnswer = (optIndex: number) => {
    if (quizLocked) return;
    stopQuizTimer();
    setQuizLocked(true);
    setSelectedOption(optIndex);

    const q = lesson.quiz[quizQIndex];
    if (optIndex === q.a) {
      setQuizScore((prev) => prev + 1);
    }
  };

  const handleNextQuizQuestion = () => {
    stopQuizTimer();
    if (quizQIndex < lesson.quiz.length - 1) {
      setQuizQIndex((prev) => prev + 1);
      setQuizLocked(false);
      setSelectedOption(null);
      setTimeLeft(20);
    } else {
      setQuizFinished(true);
      const passed = quizScore >= 2;
      if (passed) {
        markComplete();
      }
    }
  };

  const LETTERS = ["A", "B", "C", "D"];
  const currentQ = lesson.quiz[quizQIndex];

  // Helper to highlight blanks in quiz questions
  const renderQWithBlank = (qStr: string) => {
    const parts = qStr.split("___");
    if (parts.length === 1) return qStr;
    return (
      <>
        {parts.map((p, idx) => (
          <span key={idx}>
            {p}
            {idx < parts.length - 1 && (
              <span className="text-[#F26419] dark:text-[#FF7A33]">______</span>
            )}
          </span>
        ))}
      </>
    );
  };

  return (
    <div className="min-h-dvh bg-[#F2F2F7] text-[#2B2721] transition-colors dark:bg-black dark:text-[#F5F1E8]">
      <div className="mx-auto w-full max-w-[480px] md:max-w-[920px] lg:max-w-[1080px] px-4 md:px-9 lg:px-11 py-5 sm:py-7 space-y-4">
        {/* ---------------- QUIZ ACTIVE VIEW ---------------- */}
        {quizActive && !quizFinished && (
          <div className="space-y-4 animate-in fade-in duration-200">
            {/* Quiz Top bar */}
            <div className="flex items-center justify-between gap-3 pt-2">
              <span className="text-[13.5px] font-semibold whitespace-nowrap text-[#6E6E73] dark:text-[#A8A29A]">
                Question {quizQIndex + 1} of {lesson.quiz.length}
              </span>
              <span
                className={cn(
                  "inline-flex items-center gap-[5px] rounded-full px-[11px] py-[5px] text-[14px] font-bold tabular-nums whitespace-nowrap transition-colors",
                  timeLeft <= 5
                    ? "bg-[#FDECEC] text-[#E5484D] dark:bg-[#3D1B1D]"
                    : "bg-[rgba(120,120,128,0.12)] text-[#2B2721] dark:bg-[rgba(120,120,128,0.24)] dark:text-[#F5F1E8]",
                )}
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  className="size-[14px]"
                >
                  <circle cx="12" cy="13" r="8" />
                  <path d="M12 9.5V13l2.5 1.5M9.5 2.5h5" />
                </svg>
                {timeLeft}s
              </span>
            </div>

            {/* Quiz Progress Bar */}
            <div className="h-[6px] overflow-hidden rounded-full bg-[rgba(120,120,128,0.22)] dark:bg-[rgba(120,120,128,0.36)]">
              <i
                className="block h-full rounded-full bg-[#F26419] transition-all duration-300 dark:bg-[#FF7A33]"
                style={{
                  width: `${Math.round((quizQIndex / lesson.quiz.length) * 100)}%`,
                }}
              />
            </div>

            {/* Quiz Question */}
            <div className="pt-2">
              <div className="text-[12.5px] font-semibold tracking-[0.05em] uppercase text-[#6E6E73] dark:text-[#A8A29A]">
                {currentQ.s}
              </div>
              <h2 className="mt-2 text-[21px] font-bold tracking-[-0.01em] leading-[1.35] text-[#2B2721] dark:text-[#F5F1E8]">
                {renderQWithBlank(currentQ.q)}
              </h2>
            </div>

            {/* Quiz Options */}
            <div className="space-y-2.5 pt-1">
              {currentQ.o.map((opt, i) => {
                const isSelected = selectedOption === i;
                const isCorrect = i === currentQ.a;
                let optClass =
                  "bg-white dark:bg-[#242019] shadow-[inset_0_0_0_1px_rgba(60,60,67,0.14)] dark:shadow-[inset_0_0_0_1px_rgba(245,241,232,0.13)] text-[#2B2721] dark:text-[#F5F1E8]";
                let ltrClass =
                  "bg-[rgba(120,120,128,0.12)] dark:bg-[rgba(120,120,128,0.24)] text-[#6E6E73] dark:text-[#A8A29A]";

                if (quizLocked) {
                  if (isCorrect) {
                    optClass =
                      "bg-[#E4F4EC] dark:bg-[#10382A] shadow-[inset_0_0_0_1.5px_#0F9D6E] text-[#2B2721] dark:text-[#F5F1E8]";
                    ltrClass = "bg-[#0F9D6E] text-white";
                  } else if (isSelected) {
                    optClass =
                      "bg-[#FDECEC] dark:bg-[#3D1B1D] shadow-[inset_0_0_0_1.5px_#E5484D] text-[#2B2721] dark:text-[#F5F1E8]";
                    ltrClass = "bg-[#E5484D] text-white";
                  }
                }

                return (
                  <button
                    key={i}
                    type="button"
                    disabled={quizLocked}
                    onClick={() => handlePickAnswer(i)}
                    className={cn(
                      "flex w-full min-h-[56px] items-center gap-3 rounded-[16px] px-4 py-3.5 text-left text-[16.5px] font-medium transition-all",
                      !quizLocked &&
                        "hover:bg-[rgba(120,120,128,0.06)] active:scale-[0.985]",
                      optClass,
                    )}
                  >
                    <span
                      className={cn(
                        "flex size-[30px] shrink-0 items-center justify-center rounded-[9px] text-[14px] font-bold",
                        ltrClass,
                      )}
                    >
                      {LETTERS[i]}
                    </span>
                    <span className="flex-1">{opt}</span>
                  </button>
                );
              })}
            </div>

            {/* Explanation box */}
            {quizLocked && (
              <div
                className={cn(
                  "rounded-[16px] p-4 text-[14.5px] leading-[1.6] animate-in fade-in duration-200",
                  selectedOption === currentQ.a
                    ? "bg-[#E4F4EC] dark:bg-[#10382A] text-[#2B2721] dark:text-[#F5F1E8]"
                    : "bg-[#FDECEC] dark:bg-[#3D1B1D] text-[#2B2721] dark:text-[#F5F1E8]",
                )}
              >
                <b
                  className={cn(
                    "block text-[13.5px] mb-0.5",
                    selectedOption === currentQ.a
                      ? "text-[#0F9D6E]"
                      : "text-[#E5484D]",
                  )}
                >
                  {selectedOption === currentQ.a
                    ? "Correct! ঠিক হয়েছে"
                    : selectedOption === -1
                      ? "Time's up! সময় শেষ"
                      : "Not quite. ঠিক হয়নি"}
                </b>
                Correct answer:{" "}
                <b className="inline font-bold">“{currentQ.o[currentQ.a]}”</b> —{" "}
                {currentQ.why}
              </div>
            )}

            {/* Next Question / Result Button */}
            {quizLocked && (
              <button
                type="button"
                onClick={handleNextQuizQuestion}
                className="flex w-full min-h-[50px] items-center justify-center gap-1.5 rounded-full bg-[#F26419] px-5 py-3 text-[16.5px] font-semibold text-white transition-all active:scale-[0.98] active:bg-[#D14E0E] dark:bg-[#FF7A33] dark:active:bg-[#FF9A5C]"
              >
                {quizQIndex === lesson.quiz.length - 1
                  ? "See My Result"
                  : "Next Question"}
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="size-[17px]"
                >
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </button>
            )}
          </div>
        )}

        {/* ---------------- QUIZ RESULT VIEW ---------------- */}
        {quizActive && quizFinished && (
          <div className="mt-8 px-1.5 text-center animate-in fade-in duration-200">
            {(() => {
              const total = lesson.quiz.length;
              const passed = quizScore >= 2;
              const pct = quizScore / total;
              const circ = 2 * Math.PI * 44;

              return (
                <>
                  <svg className="mx-auto size-[104px]" viewBox="0 0 104 104">
                    <circle
                      cx="52"
                      cy="52"
                      r="44"
                      fill="none"
                      stroke="rgba(120,120,128,0.22)"
                      strokeWidth="10"
                    />
                    <circle
                      cx="52"
                      cy="52"
                      r="44"
                      fill="none"
                      stroke={passed ? "#0F9D6E" : "#F26419"}
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeDasharray={circ}
                      strokeDashoffset={circ * (1 - pct)}
                      transform="rotate(-90 52 52)"
                      className="transition-all duration-700 ease-out"
                    />
                    <text
                      x="52"
                      y="60"
                      textAnchor="middle"
                      fontSize="24"
                      fontWeight="800"
                      fill="currentColor"
                      className="text-[#2B2721] dark:text-[#F5F1E8]"
                    >
                      {quizScore}/{total}
                    </text>
                  </svg>

                  <h2 className="mt-4 text-[22px] font-bold tracking-[-0.01em] text-[#2B2721] dark:text-[#F5F1E8]">
                    {passed ? "Lesson complete!" : "Almost there"}
                  </h2>

                  <p className="mt-1 text-[15px] leading-[1.6] text-[#6E6E73] dark:text-[#A8A29A]">
                    {passed ? (
                      <>
                        You passed the {lesson.title} quiz.{" "}
                        <span className="font-['Hind_Siliguri']">
                          এই লেসনটি সম্পন্ন হয়েছে।
                        </span>
                      </>
                    ) : (
                      <>
                        You need 2 of 3 to complete this lesson. Read the
                        patterns once more and try again —{" "}
                        <span className="font-['Hind_Siliguri']">
                          আবার চেষ্টা করুন।
                        </span>
                      </>
                    )}
                  </p>

                  <div className="mt-6 space-y-2">
                    {passed && nextLesson ? (
                      <Link
                        href={`/grammar/${nextLesson.cat || category.id}/${nextLesson.id}`}
                        className="flex w-full min-h-[50px] items-center justify-center gap-1.5 rounded-full bg-[#F26419] px-5 py-3 text-[16.5px] font-semibold text-white transition-all active:scale-[0.98] active:bg-[#D14E0E] dark:bg-[#FF7A33] dark:active:bg-[#FF9A5C]"
                      >
                        Next Lesson: {nextLesson.title}
                      </Link>
                    ) : (
                      <Link
                        href={`/grammar/${category.id}`}
                        className="flex w-full min-h-[50px] items-center justify-center gap-1.5 rounded-full bg-[#F26419] px-5 py-3 text-[16.5px] font-semibold text-white transition-all active:scale-[0.98] active:bg-[#D14E0E] dark:bg-[#FF7A33] dark:active:bg-[#FF9A5C]"
                      >
                        Back to {category.name}
                      </Link>
                    )}

                    <button
                      type="button"
                      onClick={startQuiz}
                      className="flex min-h-[44px] w-full items-center justify-center p-2 text-[16px] font-medium text-[#F26419] transition-opacity active:opacity-55 dark:text-[#FF7A33]"
                    >
                      Retake Quiz
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setQuizActive(false);
                        setQuizFinished(false);
                      }}
                      className="flex min-h-[44px] w-full items-center justify-center p-2 text-[16px] font-medium text-[#F26419] transition-opacity active:opacity-55 dark:text-[#FF7A33]"
                    >
                      Review This Lesson
                    </button>
                  </div>
                </>
              );
            })()}
          </div>
        )}

        {/* ---------------- LESSON BODY VIEW ---------------- */}
        {!quizActive && (
          <div className="space-y-4 animate-in fade-in duration-200">
            {/* Lesson Head */}
            <div className="pt-1">
              <div className="text-[13.5px] text-[#6E6E73] dark:text-[#A8A29A]">
                Level {lesson.level} · {category.name} · {lesson.mins} min
                {isCompleted && (
                  <>
                    {" "}
                    ·{" "}
                    <span className="font-semibold text-[#0F9D6E]">
                      Completed
                    </span>
                  </>
                )}
              </div>
              <h1 className="mt-2 text-[28px] font-bold tracking-[-0.02em] leading-[1.18] text-[#2B2721] dark:text-[#F5F1E8]">
                {lesson.title}
              </h1>
              <p className="font-['Hind_Siliguri'] text-[15.5px] text-[#6E6E73] dark:text-[#A8A29A] mt-0.5">
                {lesson.bn}
              </p>
            </div>

            {/* 1. When to Use */}
            <div className="pt-2 text-[13px] font-normal tracking-[0.04em] uppercase text-[#6E6E73] dark:text-[#A8A29A]">
              When to Use
            </div>
            <div className="rounded-[20px] bg-white dark:bg-[#242019] shadow-[0_1px_2px_rgba(16,24,40,0.04)] dark:shadow-[0_1px_2px_rgba(0,0,0,0.3)] overflow-hidden">
              {lesson.whenUse.map((u, i) => (
                <div
                  key={i}
                  className={cn(
                    "relative px-4 py-[13px]",
                    i > 0 &&
                      "before:absolute before:top-0 before:left-4 before:right-0 before:h-[0.5px] before:bg-[rgba(60,60,67,0.14)] dark:before:bg-[rgba(245,241,232,0.13)]",
                  )}
                >
                  <span className="block text-[16.5px] font-semibold leading-[1.35] text-[#2B2721] dark:text-[#F5F1E8]">
                    {u.t}
                  </span>
                  <span className="block font-['Hind_Siliguri'] text-[14px] text-[#6E6E73] dark:text-[#A8A29A] mt-[1px]">
                    {u.b}
                  </span>
                  <span className="block text-[15.5px] leading-[1.5] text-[#2B2721] dark:text-[#F5F1E8] mt-[3px]">
                    “{u.e}”
                  </span>
                </div>
              ))}
            </div>

            {/* 2. Sentence Patterns */}
            <div className="pt-2 text-[13px] font-normal tracking-[0.04em] uppercase text-[#6E6E73] dark:text-[#A8A29A]">
              Sentence Patterns
            </div>
            <div className="rounded-[20px] bg-white dark:bg-[#242019] shadow-[0_1px_2px_rgba(16,24,40,0.04)] dark:shadow-[0_1px_2px_rgba(0,0,0,0.3)] overflow-hidden">
              {lesson.patterns.map((p, i) => (
                <div
                  key={i}
                  className={cn(
                    "relative px-4 py-[13px]",
                    i > 0 &&
                      "before:absolute before:top-0 before:left-4 before:right-0 before:h-[0.5px] before:bg-[rgba(60,60,67,0.14)] dark:before:bg-[rgba(245,241,232,0.13)]",
                  )}
                >
                  <div className="text-[11.5px] font-semibold tracking-[0.05em] uppercase text-[#6E6E73] dark:text-[#A8A29A] mb-[3px]">
                    {p.label}
                  </div>
                  <div className="text-[16.5px] font-semibold leading-[1.4] text-[#2B2721] dark:text-[#F5F1E8]">
                    {p.f}
                  </div>
                  <span className="block text-[15.5px] leading-[1.5] text-[#2B2721] dark:text-[#F5F1E8] mt-[3px]">
                    “{p.e}”
                  </span>
                  <span className="block font-['Hind_Siliguri'] text-[14px] text-[#6E6E73] dark:text-[#A8A29A] mt-[1px]">
                    {p.b}
                  </span>
                </div>
              ))}
            </div>

            {/* 3. Speaking Patterns */}
            <div className="pt-2 text-[13px] font-normal tracking-[0.04em] uppercase text-[#6E6E73] dark:text-[#A8A29A]">
              Speaking Patterns
            </div>
            <div className="rounded-[20px] bg-white dark:bg-[#242019] shadow-[0_1px_2px_rgba(16,24,40,0.04)] dark:shadow-[0_1px_2px_rgba(0,0,0,0.3)] overflow-hidden">
              {lesson.speaking.map((s, i) => {
                const parts = s.f.split("___");
                return (
                  <div
                    key={i}
                    className={cn(
                      "relative px-4 py-[13px]",
                      i > 0 &&
                        "before:absolute before:top-0 before:left-4 before:right-0 before:h-[0.5px] before:bg-[rgba(60,60,67,0.14)] dark:before:bg-[rgba(245,241,232,0.13)]",
                    )}
                  >
                    <div className="text-[16.5px] font-semibold leading-[1.4] text-[#2B2721] dark:text-[#F5F1E8]">
                      {parts.map((part, pIdx) => (
                        <span key={pIdx}>
                          {part}
                          {pIdx < parts.length - 1 && (
                            <span className="text-[#F26419] dark:text-[#FF7A33]">
                              ___
                            </span>
                          )}
                        </span>
                      ))}
                    </div>
                    <span className="block text-[15.5px] leading-[1.5] text-[#2B2721] dark:text-[#F5F1E8] mt-[3px]">
                      “{s.e}”
                    </span>
                    <span className="block font-['Hind_Siliguri'] text-[14px] text-[#6E6E73] dark:text-[#A8A29A] mt-[1px]">
                      {s.m}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* 4. Common Mistakes */}
            <div className="pt-2 text-[13px] font-normal tracking-[0.04em] uppercase text-[#6E6E73] dark:text-[#A8A29A]">
              Common Mistakes
            </div>
            <div className="rounded-[20px] bg-white dark:bg-[#242019] shadow-[0_1px_2px_rgba(16,24,40,0.04)] dark:shadow-[0_1px_2px_rgba(0,0,0,0.3)] overflow-hidden">
              {lesson.mistakes.map((m, i) => (
                <div
                  key={i}
                  className={cn(
                    "relative px-4 py-[13px] space-y-1.5",
                    i > 0 &&
                      "before:absolute before:top-0 before:left-4 before:right-0 before:h-[0.5px] before:bg-[rgba(60,60,67,0.14)] dark:before:bg-[rgba(245,241,232,0.13)]",
                  )}
                >
                  <div className="flex items-start gap-[9px] text-[15.5px] leading-[1.5] text-[#6E6E73] dark:text-[#A8A29A]">
                    <span className="w-[19px] shrink-0 text-center font-bold text-[#AEAEB2] dark:text-[#6E675C]">
                      ✕
                    </span>
                    <s className="decoration-[#AEAEB2] dark:decoration-[#6E675C]">
                      {m.w}
                    </s>
                  </div>
                  <div className="flex items-start gap-[9px] text-[15.5px] font-semibold leading-[1.5] text-[#2B2721] dark:text-[#F5F1E8]">
                    <span className="w-[19px] shrink-0 text-center font-bold text-[#0F9D6E]">
                      ✓
                    </span>
                    <div>
                      <span>{m.r}</span>
                      <span className="block font-['Hind_Siliguri'] font-normal text-[14px] text-[#6E6E73] dark:text-[#A8A29A] mt-1">
                        {m.n}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* 5. Practice & Next Step */}
            <div className="pt-2 text-[13px] font-normal tracking-[0.04em] uppercase text-[#6E6E73] dark:text-[#A8A29A]">
              Practice &amp; Next Step
            </div>
            <p className="text-[14.5px] leading-[1.55] text-[#6E6E73] dark:text-[#A8A29A]">
              Answer 3 real-life situation questions. Get 2 or more right to
              complete this lesson.
            </p>
            <button
              type="button"
              onClick={startQuiz}
              className="flex w-full min-h-[50px] items-center justify-center gap-[7px] rounded-full bg-[#F26419] px-5 py-3 text-[16.5px] font-semibold text-white transition-all active:scale-[0.98] active:bg-[#D14E0E] dark:bg-[#FF7A33] dark:active:bg-[#FF9A5C]"
            >
              <svg
                viewBox="0 0 24 24"
                fill="currentColor"
                className="size-[19px]"
              >
                <path d="M8 5.5v13l11-6.5z" />
              </svg>
              Start Lesson Quiz
            </button>
            {nextLesson ? (
              <Link
                href={`/grammar/${nextLesson.cat || category.id}/${nextLesson.id}`}
                className="flex min-h-[44px] w-full items-center justify-center gap-1.5 p-2 text-[16px] font-medium text-[#F26419] transition-opacity active:opacity-55 dark:text-[#FF7A33]"
              >
                Next Lesson: {nextLesson.title}
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="size-[17px]"
                >
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </Link>
            ) : (
              <p className="text-center text-[14px] text-[#AEAEB2] dark:text-[#6E675C]">
                This is the last lesson in the course.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
