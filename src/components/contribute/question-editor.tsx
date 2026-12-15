"use client";

import { useState } from "react";
import { ChevronDown, Plus, X } from "lucide-react";
import { useT } from "@/components/language-provider";
import { cn } from "@/lib/utils";
import {
  type DraftQuestion,
  type DifficultyLevelValue,
  QUIZ_TYPE_FALLBACKS,
  CLASS_OPTIONS,
  quizTypeI18n,
} from "./types";

const CARD =
  "rounded-[20px] border border-border/60 bg-card shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden";
const FIELD = "px-4 py-3 border-t border-border/50 first:border-t-0";
const LABEL = "block text-[12.5px] font-medium text-muted-foreground mb-1";
const INPUT =
  "w-full bg-transparent text-[15.5px] text-foreground placeholder:text-muted-foreground/50 outline-none";

const DIFFICULTIES: DifficultyLevelValue[] = ["EASY", "MEDIUM", "HARD"];

export function emptyDraft(preset?: Partial<DraftQuestion>): DraftQuestion {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    quizType: preset?.quizType ?? "Grammar",
    questionText: preset?.questionText ?? "",
    options: preset?.options ?? ["", "", "", ""],
    difficultyLevel: preset?.difficultyLevel ?? "EASY",
    answer: preset?.answer ?? "",
    explanation: preset?.explanation ?? "",
    class: preset?.class ?? [],
  };
}

interface QuestionEditorProps {
  value: DraftQuestion;
  onChange: (next: DraftQuestion) => void;
  typeOptions: { value: string; label: string }[];
  defaultOptionalOpen?: boolean;
}

export function QuestionEditor({
  value,
  onChange,
  typeOptions,
  defaultOptionalOpen = false,
}: QuestionEditorProps) {
  const t = useT();
  const [optionalOpen, setOptionalOpen] = useState(
    defaultOptionalOpen || Boolean(value.explanation || value.class.length)
  );

  const filledOptions = value.options.map((o) => o.trim()).filter(Boolean);
  const effectiveTypes = typeOptions.length ? typeOptions : QUIZ_TYPE_FALLBACKS;

  function updateOption(idx: number, nextVal: string) {
    const prevVal = value.options[idx];
    const nextOptions = value.options.map((o, i) => (i === idx ? nextVal : o));
    const nextAnswer =
      value.answer === prevVal ? nextVal.trim() : value.answer;
    onChange({ ...value, options: nextOptions, answer: nextAnswer });
  }

  function removeOption(idx: number) {
    if (value.options.length <= 2) return;
    const removed = value.options[idx];
    const nextOptions = value.options.filter((_, i) => i !== idx);
    const nextAnswer = value.answer === removed ? "" : value.answer;
    onChange({ ...value, options: nextOptions, answer: nextAnswer });
  }

  function toggleClass(cls: string) {
    onChange({
      ...value,
      class: value.class.includes(cls)
        ? value.class.filter((c) => c !== cls)
        : [...value.class, cls],
    });
  }

  return (
    <div className="space-y-1">
      <div className="text-[12.5px] font-semibold uppercase tracking-[0.05em] text-muted-foreground mx-4 mt-1 mb-2">
        {t("প্রশ্ন", "Question")}
      </div>

      <div className={CARD}>
        <div className={FIELD}>
          <label className={LABEL}>{t("কুইজের ধরন", "Quiz type")}</label>
          <select
            value={value.quizType}
            onChange={(e) => onChange({ ...value, quizType: e.target.value })}
            className={cn(INPUT, "cursor-pointer")}
          >
            {effectiveTypes.map((opt) => (
              <option
                key={opt.value}
                value={opt.value}
                className="bg-card text-foreground"
              >
                {t(...quizTypeI18n(opt.value))}
              </option>
            ))}
          </select>
        </div>

        <div className={FIELD}>
          <label className={LABEL}>
            {t("প্রশ্নের লেখা *", "Question text *")}
          </label>
          <textarea
            rows={2}
            value={value.questionText}
            onChange={(e) =>
              onChange({ ...value, questionText: e.target.value })
            }
            placeholder={t("প্রশ্নটি লিখুন…", "Write the question")}
            className={cn(INPUT, "resize-y leading-relaxed")}
          />
        </div>

        <div className={FIELD}>
          <label className={LABEL}>
            {t("অপশনসমূহ * (কমপক্ষে ২টি)", "Options * (minimum 2)")}
          </label>
          <div className="space-y-1.5">
            {value.options.map((opt, idx) => (
              <div key={idx} className="flex items-center gap-2 py-0.5">
                <span className="w-5 text-sm font-semibold text-muted-foreground shrink-0">
                  {String.fromCharCode(65 + idx)}
                </span>
                <input
                  type="text"
                  value={opt}
                  onChange={(e) => updateOption(idx, e.target.value)}
                  placeholder={`Option ${idx + 1}`}
                  className="flex-1 min-w-0 bg-transparent border-b border-border/50 py-1.5 text-[15px] text-foreground placeholder:text-muted-foreground/50 outline-none"
                />
                <button
                  type="button"
                  onClick={() => removeOption(idx)}
                  disabled={value.options.length <= 2}
                  aria-label={t("অপশন মুছুন", "Remove option")}
                  className="size-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground disabled:opacity-35 cursor-pointer shrink-0"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() =>
              onChange({ ...value, options: [...value.options, ""] })
            }
            className="inline-flex items-center gap-1 text-[14px] font-semibold text-primary pt-2.5 cursor-pointer"
          >
            <Plus className="size-4" />
            {t("অপশন যোগ করুন", "Add option")}
          </button>
        </div>

        <div className={FIELD}>
          <label className={LABEL}>
            {t("সঠিক উত্তর *", "Correct answer *")}
          </label>
          <select
            value={value.answer}
            onChange={(e) => onChange({ ...value, answer: e.target.value })}
            className={cn(INPUT, "cursor-pointer")}
          >
            {filledOptions.length === 0 ? (
              <option value="" className="bg-card text-muted-foreground">
                {t("আগে অপশন লিখুন", "Add options first")}
              </option>
            ) : (
              <>
                <option value="" className="bg-card text-muted-foreground">
                  {t("সঠিক উত্তর নির্বাচন করুন", "Select correct answer")}
                </option>
                {filledOptions.map((opt, idx) => (
                  <option
                    key={`${opt}-${idx}`}
                    value={opt}
                    className="bg-card text-foreground"
                  >
                    {opt}
                  </option>
                ))}
              </>
            )}
          </select>
        </div>

        <div className={FIELD}>
          <label className={LABEL}>{t("কঠিনতা", "Difficulty")}</label>
          <div className="grid grid-cols-3 gap-0.5 rounded-[11px] bg-muted p-0.5">
            {DIFFICULTIES.map((diff) => {
              const active = value.difficultyLevel === diff;
              return (
                <button
                  key={diff}
                  type="button"
                  onClick={() =>
                    onChange({ ...value, difficultyLevel: diff })
                  }
                  className={cn(
                    "min-h-[34px] rounded-[9px] text-[13px] font-medium transition-all cursor-pointer",
                    active
                      ? "bg-card text-foreground font-semibold shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {diff}
                </button>
              );
            })}
          </div>
        </div>

        <div className="border-t border-border/50">
          <button
            type="button"
            onClick={() => setOptionalOpen((o) => !o)}
            className="flex w-full items-center justify-between px-4 py-3.5 text-[15px] font-semibold text-foreground hover:bg-muted/40 transition-colors cursor-pointer"
          >
            <span>{t("ঐচ্ছিক বিবরণ", "Optional details")}</span>
            <ChevronDown
              className={cn(
                "size-4 text-muted-foreground transition-transform",
                optionalOpen && "rotate-180"
              )}
            />
          </button>

          {optionalOpen ? (
            <div className="divide-y divide-border/50 border-t border-border/50">
              <div className={FIELD}>
                <label className={LABEL}>
                  {t("ব্যাখ্যা (ঐচ্ছিক)", "Explanation")}
                </label>
                <textarea
                  rows={2}
                  value={value.explanation}
                  onChange={(e) =>
                    onChange({ ...value, explanation: e.target.value })
                  }
                  placeholder={t(
                    "কেন এই উত্তরটি সঠিক…",
                    "Why this answer is correct"
                  )}
                  className={cn(INPUT, "resize-y leading-relaxed")}
                />
              </div>

              <div className={FIELD}>
                <label className={LABEL}>
                  {t("শ্রেণি / লেভেল ট্যাগ", "Class / level tags")}
                </label>
                <div className="flex flex-wrap gap-2 pt-1">
                  {CLASS_OPTIONS.map((cls) => {
                    const active = value.class.includes(cls);
                    return (
                      <button
                        key={cls}
                        type="button"
                        onClick={() => toggleClass(cls)}
                        className={cn(
                          "px-3.5 py-1.5 rounded-full text-[13.5px] font-medium transition-colors cursor-pointer",
                          active
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted text-foreground hover:bg-muted/80"
                        )}
                      >
                        {cls}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export type DraftValidationError =
  | "type-required"
  | "text-required"
  | "options-required"
  | "answer-required"
  | "answer-mismatch"
  | "duplicate-in-list";

export function validateDraft(q: DraftQuestion): DraftValidationError | null {
  if (!q.quizType.trim()) return "type-required";
  if (!q.questionText.trim()) return "text-required";
  const options = q.options.filter((o) => o.trim());
  if (options.length < 2) return "options-required";
  if (!q.answer.trim()) return "answer-required";
  if (!options.includes(q.answer.trim())) return "answer-mismatch";
  return null;
}

export const DRAFT_ERROR_I18N: Record<DraftValidationError, [string, string]> = {
  "type-required": ["কুইজের ধরন আবশ্যক।", "Quiz type is required."],
  "text-required": ["প্রশ্নের লেখা আবশ্যক।", "Question text is required."],
  "options-required": [
    "কমপক্ষে ২টি খালি নয় এমন অপশন আবশ্যক।",
    "At least 2 non-empty options are required.",
  ],
  "answer-required": ["সঠিক উত্তর আবশ্যক।", "Correct answer is required."],
  "answer-mismatch": [
    "সঠিক উত্তরটি একটি অপশনের সাথে মিলতে হবে।",
    "The correct answer must match one of the options.",
  ],
  "duplicate-in-list": [
    "এই প্রশ্নটি আপনার পর্যালোচনা তালিকায় ইতিমধ্যেই আছে।",
    "This question text is already in your review list.",
  ],
};
