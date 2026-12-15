"use client";

import { Plus, X } from "lucide-react";
import { useT } from "@/components/language-provider";
import { cn } from "@/lib/utils";
import { type DraftWord, type WordLevelValue } from "./types";

const CARD =
  "rounded-[20px] border border-border/60 bg-card shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden";
const SECTION_H =
  "text-[12.5px] font-semibold uppercase tracking-[0.05em] text-muted-foreground mx-4 mt-5 mb-2";
const FIELD = "px-4 py-3 border-t border-border/50 first:border-t-0";
const LABEL = "block text-[12.5px] font-medium text-muted-foreground mb-1";
const INPUT =
  "w-full bg-transparent text-[15.5px] text-foreground placeholder:text-muted-foreground/50 outline-none";

const WORD_LEVELS: WordLevelValue[] = ["A1", "A2", "B1", "B2", "C1", "C2"];
const WORD_TYPES = [
  "Noun",
  "Verb",
  "Adjective",
  "Adverb",
  "Pronoun",
  "Preposition",
  "Conjunction",
  "Interjection",
  "Phrasal Verb",
  "Idiom",
];

export function emptyWordDraft(preset?: Partial<DraftWord>): DraftWord {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    word: preset?.word ?? "",
    meaningBn: preset?.meaningBn ?? [""],
    definitionEn: preset?.definitionEn ?? "",
    definitionBn: preset?.definitionBn ?? "",
    examplesEn: preset?.examplesEn ?? [],
    examplesBn: preset?.examplesBn ?? [],
    synonyms: preset?.synonyms ?? [],
    antonyms: preset?.antonyms ?? [],
    level: preset?.level ?? "A1",
    category: preset?.category ?? "Oxford5000",
    wordType: preset?.wordType ?? [],
  };
}

export function StringListEditor({
  label,
  values,
  onChange,
  placeholder,
}: {
  label: string;
  values: string[];
  onChange: (next: string[]) => void;
  placeholder: string;
}) {
  const t = useT();
  const rows = values.length ? values : [""];

  function update(idx: number, val: string) {
    const next = [...rows];
    next[idx] = val;
    onChange(next);
  }

  function remove(idx: number) {
    if (rows.length <= 1) {
      onChange([""]);
      return;
    }
    onChange(rows.filter((_, i) => i !== idx));
  }

  return (
    <div className={FIELD}>
      <label className={LABEL}>{label}</label>
      <div className="space-y-1.5">
        {rows.map((val, idx) => (
          <div key={idx} className="flex items-center gap-2 py-0.5">
            <input
              type="text"
              value={val}
              onChange={(e) => update(idx, e.target.value)}
              placeholder={placeholder}
              className="flex-1 min-w-0 bg-transparent border-b border-border/50 py-1.5 text-[15px] text-foreground placeholder:text-muted-foreground/50 outline-none"
            />
            <button
              type="button"
              onClick={() => remove(idx)}
              aria-label={t("আইটেম মুছুন", "Remove")}
              className="size-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer shrink-0"
            >
              <X className="size-3.5" />
            </button>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={() => onChange([...rows, ""])}
        className="inline-flex items-center gap-1 text-[14px] font-semibold text-primary pt-2 cursor-pointer"
      >
        <Plus className="size-4" />
        {t("যোগ করুন", "Add")}
      </button>
    </div>
  );
}

interface WordEditorProps {
  value: DraftWord;
  onChange: (next: DraftWord) => void;
  defaultOptionalOpen?: boolean;
}

export function WordEditor({ value, onChange }: WordEditorProps) {
  const t = useT();

  function toggleWordType(wt: string) {
    const exists = value.wordType.includes(wt);
    onChange({
      ...value,
      wordType: exists
        ? value.wordType.filter((x) => x !== wt)
        : [...value.wordType, wt],
    });
  }

  return (
    <div>
      <div className={cn(SECTION_H, "mt-1")}>{t("শব্দ", "Word")}</div>
      <div className={CARD}>
        <div className={FIELD}>
          <label className={LABEL}>
            {t("ইংরেজি শব্দ *", "English word *")}
          </label>
          <input
            type="text"
            value={value.word}
            onChange={(e) => onChange({ ...value, word: e.target.value })}
            placeholder="e.g. brilliant"
            className={INPUT}
          />
        </div>

        <div className={FIELD}>
          <label className={LABEL}>{t("লেভেল", "Level")}</label>
          <div className="grid grid-cols-6 gap-0.5 rounded-[11px] bg-muted p-0.5">
            {WORD_LEVELS.map((lv) => {
              const active = value.level === lv;
              return (
                <button
                  key={lv}
                  type="button"
                  onClick={() => onChange({ ...value, level: lv })}
                  className={cn(
                    "min-h-[34px] rounded-[9px] text-[13px] font-medium transition-all cursor-pointer",
                    active
                      ? "bg-card text-foreground font-semibold shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {lv}
                </button>
              );
            })}
          </div>
        </div>

        <div className={FIELD}>
          <label className={LABEL}>{t("ক্যাটাগরি", "Category")}</label>
          <input
            type="text"
            value={value.category}
            onChange={(e) => onChange({ ...value, category: e.target.value })}
            placeholder="Oxford5000"
            className={INPUT}
          />
        </div>

        <div className={FIELD}>
          <label className={LABEL}>
            {t("শব্দের ধরন (Parts of Speech)", "Word type (Parts of Speech)")}
          </label>
          <div className="flex flex-wrap gap-2 pt-1">
            {WORD_TYPES.map((wt) => {
              const active = value.wordType.includes(wt);
              return (
                <button
                  key={wt}
                  type="button"
                  onClick={() => toggleWordType(wt)}
                  className={cn(
                    "px-3.5 py-1.5 rounded-full text-[13.5px] font-medium transition-colors cursor-pointer",
                    active
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-foreground hover:bg-muted/80"
                  )}
                >
                  {wt}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 lg:gap-5">
        <div>
          <div className={SECTION_H}>{t("বাংলা অর্থ", "Bangla Meanings")}</div>
          <div className={CARD}>
            <StringListEditor
              label={t("অর্থসমূহ (বাংলা) *", "Meanings (বাংলা) *")}
              values={value.meaningBn}
              onChange={(meaningBn) => onChange({ ...value, meaningBn })}
              placeholder={t("বাংলা অর্থ", "Bangla meaning")}
            />
          </div>

          <div className={SECTION_H}>{t("সংজ্ঞা", "Definitions")}</div>
          <div className={CARD}>
            <div className={FIELD}>
              <label className={LABEL}>
                {t("সংজ্ঞা (ইংরেজি)", "Definition (English)")}
              </label>
              <textarea
                rows={2}
                value={value.definitionEn}
                onChange={(e) =>
                  onChange({ ...value, definitionEn: e.target.value })
                }
                placeholder={t(
                  "শব্দটির ইংরেজি সংজ্ঞা",
                  "What the word means"
                )}
                className={cn(INPUT, "resize-y leading-relaxed")}
              />
            </div>

            <div className={FIELD}>
              <label className={LABEL}>
                {t("সংজ্ঞা (বাংলা)", "Definition (বাংলা)")}
              </label>
              <textarea
                rows={2}
                value={value.definitionBn}
                onChange={(e) =>
                  onChange({ ...value, definitionBn: e.target.value })
                }
                placeholder={t("বাংলায় সংজ্ঞা", "Definition in Bangla")}
                className={cn(INPUT, "resize-y leading-relaxed")}
              />
            </div>
          </div>
        </div>

        <div>
          <div className={SECTION_H}>{t("উদাহরণ", "Examples")}</div>
          <div className={CARD}>
            <StringListEditor
              label={t(
                "উদাহরণ বাক্য (ইংরেজি)",
                "Example sentences (English)"
              )}
              values={value.examplesEn}
              onChange={(examplesEn) => onChange({ ...value, examplesEn })}
              placeholder="Example sentence"
            />
            <StringListEditor
              label={t("উদাহরণ বাক্য (বাংলা)", "Example sentences (বাংলা)")}
              values={value.examplesBn}
              onChange={(examplesBn) => onChange({ ...value, examplesBn })}
              placeholder="উদাহরণ বাক্য"
            />
          </div>

          <div className={SECTION_H}>
            {t("সম্পর্কিত শব্দ", "Related Words")}
          </div>
          <div className={CARD}>
            <StringListEditor
              label={t("সমার্থক শব্দ (Synonyms)", "Synonyms")}
              values={value.synonyms}
              onChange={(synonyms) => onChange({ ...value, synonyms })}
              placeholder="Synonym"
            />
            <StringListEditor
              label={t("বিপরীত শব্দ (Antonyms)", "Antonyms")}
              values={value.antonyms}
              onChange={(antonyms) => onChange({ ...value, antonyms })}
              placeholder="Antonym"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export type WordDraftValidationError =
  | "word-required"
  | "meaning-required"
  | "duplicate-in-list";

export function validateWordDraft(d: DraftWord): WordDraftValidationError | null {
  if (!d.word.trim()) return "word-required";
  if (d.meaningBn.every((m) => !m.trim())) return "meaning-required";
  return null;
}

export const WORD_DRAFT_ERROR_I18N: Record<
  WordDraftValidationError,
  [string, string]
> = {
  "word-required": ["শব্দটি আবশ্যক।", "Word is required."],
  "meaning-required": [
    "কমপক্ষে একটি বাংলা অর্থ আবশ্যক।",
    "At least one Bangla meaning is required.",
  ],
  "duplicate-in-list": [
    "এই শব্দটি আপনার পর্যালোচনা তালিকায় ইতিমধ্যেই আছে।",
    "This word is already in your review list.",
  ],
};
