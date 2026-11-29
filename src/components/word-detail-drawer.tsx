"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  Bookmark,
  Check,
  CheckCircle,
  ChevronRight,
  Volume2,
  Loader2,
  ArrowUpRight,
} from "lucide-react";
import { useTTS } from "@/lib/use-speak";
import { useLearnedWords } from "@/lib/use-learned-words";
import { useBookmarkedWords } from "@/lib/use-bookmarked-words";
import { useT } from "@/components/language-provider";
import { cn } from "@/lib/utils";
import type { Word } from "@/lib/data";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
} from "@/components/ui/drawer";

export const normalizeWord = (
  w: Partial<Word> & { id: number; word: string }
): Word => ({
  id: w.id,
  word: w.word,
  meaningBn: Array.isArray(w.meaningBn)
    ? w.meaningBn
    : [w.definitionBn || ""].filter(Boolean),
  definitionEn: w.definitionEn || "",
  definitionBn: w.definitionBn || "",
  examplesEn: Array.isArray(w.examplesEn) ? w.examplesEn : [],
  examples_bn: Array.isArray(w.examples_bn) ? w.examples_bn : [],
  synonyms: Array.isArray(w.synonyms) ? w.synonyms : [],
  antonyms: Array.isArray(w.antonyms) ? w.antonyms : [],
  level: (w.level as Word["level"]) || "A1",
  category: w.category || "Oxford3000",
  wordType: Array.isArray(w.wordType) ? w.wordType : [],
});

export function SeamlessWordDrawerContent({ word }: { word: Word }) {
  const { speak, isLoading, isPlaying, activeText } = useTTS();
  const isThisWordActive = activeText === word.word;
  const isThisWordLoading = isThisWordActive && isLoading;
  const isThisWordPlaying = isThisWordActive && isPlaying;
  const t = useT();
  const { isLearned, toggleLearned } = useLearnedWords();
  const { isBookmarked, toggleBookmark } = useBookmarkedWords();
  const learned = isLearned(word.id);
  const bookmarked = isBookmarked(word.id);

  const primaryMeanings = useMemo(
    () => (word.meaningBn || []).filter((m) => m && m !== "..."),
    [word.meaningBn]
  );

  const wordSlug = encodeURIComponent(word.word.toLowerCase());
  const formattedCategory = word.category
    ? word.category.replace(/([a-z])([A-Z])/g, "$1 $2")
    : "";

  const renderHighlightedSentence = (sentence: string, targetWord: string) => {
    if (!sentence || !targetWord) return sentence;
    const escaped = targetWord.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(`\\b(${escaped})\\b`, "gi");
    const parts = sentence.split(regex);

    return parts.map((part, i) =>
      part.toLowerCase() === targetWord.toLowerCase() ? (
        <mark
          key={i}
          className="rounded-[5px] bg-[#242423]/[0.08] px-1 py-0.5 font-semibold text-[#242423] dark:bg-white/[0.14] dark:text-white"
        >
          {part}
        </mark>
      ) : (
        part
      )
    );
  };

  return (
    <div className="flex flex-col pb-2">
      {/* Header Row: Audio + Word + Metadata + Action Buttons */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <button
            type="button"
            onClick={() => speak(word.word)}
            className="mt-0.5 flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#f1f1ef] text-[#242423] transition-all duration-150 hover:bg-[#242423] hover:text-white active:scale-95 dark:bg-[#252528] dark:text-[#f3f3f2] dark:hover:bg-white dark:hover:text-[#242423]"
            title={t("উচ্চারণ শুনুন", "Listen to pronunciation")}
            aria-label={`Listen to ${word.word}`}
          >
            {isThisWordLoading ? (
              <Loader2 className="size-5 animate-spin text-amber-500" />
            ) : isThisWordPlaying ? (
              <Volume2 className="size-5 text-emerald-600 animate-pulse dark:text-emerald-400" />
            ) : (
              <Volume2 className="size-5" />
            )}
          </button>

          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
              <h2 className="text-[24px] font-bold leading-tight tracking-tight text-[#1C1C1E] dark:text-[#F5F5F7] sm:text-[26px]">
                <Link
                  href={`/vocabulary/${wordSlug}`}
                  className="transition-colors hover:text-[#007AFF] dark:hover:text-[#0A84FF]"
                >
                  {word.word}
                </Link>
              </h2>

              {word.level && (
                <span className="inline-flex items-center rounded-full bg-[rgba(120,120,128,0.12)] px-2 py-0.5 font-mono text-[11.5px] font-bold text-[#6E6E73] dark:text-[#A1A1A6]">
                  {word.level}
                </span>
              )}

              {learned && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400">
                  <span className="size-1.5 rounded-full bg-emerald-500" />
                  {t("আয়ত্ত", "Mastered")}
                </span>
              )}
            </div>

            {/* Metadata Line: Part of Speech • Category */}
            {(word.wordType?.length > 0 || formattedCategory) && (
              <p className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[12.5px] text-[#242423]/60 dark:text-zinc-400">
                {word.wordType?.length > 0 && (
                  <span className="font-mono text-[11.5px] font-medium text-[#242423]/75 dark:text-zinc-300">
                    {word.wordType.join(" · ")}
                  </span>
                )}
                {word.wordType?.length > 0 && formattedCategory && (
                  <span
                    aria-hidden="true"
                    className="text-[#242423]/25 dark:text-zinc-600"
                  >
                    •
                  </span>
                )}
                {formattedCategory && (
                  <span className="truncate">{formattedCategory}</span>
                )}
              </p>
            )}
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => toggleBookmark(word.id)}
            aria-pressed={bookmarked}
            aria-label={
              bookmarked
                ? t("সংরক্ষণ সরান", "Remove bookmark")
                : t("সংরক্ষণ করুন", "Save word")
            }
            title={
              bookmarked
                ? t("সংরক্ষণ সরান", "Remove bookmark")
                : t("সংরক্ষণ করুন", "Save word")
            }
            className={cn(
              "flex size-10 cursor-pointer items-center justify-center rounded-full transition-all duration-150 active:scale-90",
              bookmarked
                ? "bg-amber-500/15 text-amber-600 ring-1 ring-amber-500/30 dark:bg-amber-500/25 dark:text-amber-400"
                : "bg-[#f1f1ef] text-[#242423]/60 hover:bg-[#e7e7e4] hover:text-[#242423] dark:bg-[#252528] dark:text-zinc-400 dark:hover:bg-[#2e2e32] dark:hover:text-zinc-200"
            )}
          >
            <Bookmark className={cn("size-4", bookmarked && "fill-current")} />
          </button>

          <button
            type="button"
            onClick={() => toggleLearned(word.id)}
            aria-pressed={learned}
            aria-label={
              learned
                ? t("শেখা বাতিল করুন", "Mark unlearned")
                : t("আয়ত্ত হিসেবে চিহ্নিত করুন", "Mark as learned")
            }
            title={
              learned
                ? t("শেখা বাতিল করুন", "Mark unlearned")
                : t("আয়ত্ত হিসেবে চিহ্নিত করুন", "Mark as learned")
            }
            className={cn(
              "flex size-10 cursor-pointer items-center justify-center rounded-full transition-all duration-150 active:scale-90",
              learned
                ? "bg-emerald-500 text-white shadow-xs hover:bg-emerald-600 dark:bg-emerald-500 dark:text-white"
                : "bg-[#f1f1ef] text-[#242423]/60 hover:bg-[#e7e7e4] hover:text-[#242423] dark:bg-[#252528] dark:text-zinc-400 dark:hover:bg-[#2e2e32] dark:hover:text-zinc-200"
            )}
          >
            <Check className="size-4 stroke-[2.4]" />
          </button>
        </div>
      </div>

      {/* Inset Bengali Meaning Module */}
      {(primaryMeanings.length > 0 || word.definitionBn) && (
        <div className="mt-4 rounded-[20px] bg-[#f1f1ef] p-4 dark:bg-[#252528]">
          {primaryMeanings.length > 0 && (
            <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
              {primaryMeanings.map((meaning, idx) => (
                <span
                  key={idx}
                  className="text-[18px] font-bold leading-snug text-[#242423] dark:text-[#f3f3f2] sm:text-[19px]"
                >
                  {meaning}
                  {idx < primaryMeanings.length - 1 && (
                    <span className="ml-2.5 font-normal text-[#242423]/25 dark:text-zinc-600">
                      ·
                    </span>
                  )}
                </span>
              ))}
            </div>
          )}

          {word.definitionBn && (
            <p
              className={cn(
                "text-[13.5px] leading-relaxed text-[#242423]/75 dark:text-zinc-300",
                primaryMeanings.length > 0 &&
                  "mt-2.5 border-t border-black/[0.05] pt-2.5 dark:border-white/[0.06]"
              )}
            >
              {word.definitionBn}
            </p>
          )}
        </div>
      )}

      {/* English Definition & Example */}
      {(word.definitionEn || (word.examplesEn && word.examplesEn.length > 0)) && (
        <div className="mt-3.5 space-y-2.5">
          {word.definitionEn && (
            <p className="text-[14px] leading-relaxed text-[#242423]/80 dark:text-zinc-200 sm:text-[14.5px]">
              {word.definitionEn}
            </p>
          )}

          {word.examplesEn && word.examplesEn.length > 0 && (
            <div className="rounded-[16px] bg-[#f8f8f6] p-3.5 ring-1 ring-black/[0.04] dark:bg-white/[0.04] dark:ring-white/[0.06]">
              <p className="text-[13.5px] leading-relaxed text-[#242423]/90 dark:text-zinc-200">
                &ldquo;{renderHighlightedSentence(word.examplesEn[0], word.word)}&rdquo;
              </p>
              {word.examples_bn?.[0] && (
                <p className="mt-1 text-[12.5px] leading-relaxed text-[#242423]/60 dark:text-zinc-400">
                  {word.examples_bn[0]}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Synonyms & Antonyms */}
      {(((word.synonyms?.length ?? 0) > 0) || ((word.antonyms?.length ?? 0) > 0)) && (
        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          {word.synonyms?.slice(0, 4).map((syn, i) => (
            <Link
              key={`syn-${i}`}
              href={`/vocabulary/${encodeURIComponent(syn.toLowerCase())}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-black/[0.04] px-2.5 py-1 text-[11.5px] font-medium text-[#242423]/80 transition-colors hover:bg-black/[0.08] hover:text-[#242423] active:scale-95 dark:bg-white/[0.06] dark:text-zinc-300 dark:hover:bg-white/[0.12]"
              title={t("সমার্থক শব্দ", "Synonym")}
            >
              <span className="size-1.5 rounded-full bg-emerald-500" />
              <span>{syn}</span>
            </Link>
          ))}
          {word.antonyms?.slice(0, 3).map((ant, i) => (
            <Link
              key={`ant-${i}`}
              href={`/vocabulary/${encodeURIComponent(ant.toLowerCase())}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-black/[0.04] px-2.5 py-1 text-[11.5px] font-medium text-[#242423]/80 transition-colors hover:bg-black/[0.08] hover:text-[#242423] active:scale-95 dark:bg-white/[0.06] dark:text-zinc-300 dark:hover:bg-white/[0.12]"
              title={t("বিপরীত শব্দ", "Antonym")}
            >
              <span className="size-1.5 rounded-full bg-rose-500" />
              <span>{ant}</span>
            </Link>
          ))}
        </div>
      )}

      {/* Footer Navigation Link */}
      <div className="mt-5 border-t border-black/[0.06] pt-3.5 dark:border-white/[0.06]">
        <Link
          href={`/vocabulary/${wordSlug}`}
          className="flex w-full items-center justify-between rounded-[16px] bg-[#f1f1ef] px-4 py-3 text-[14px] font-semibold text-[#1C1C1E] transition-all hover:bg-[#e7e7e4] active:scale-[0.99] dark:bg-[#252528] dark:text-[#F5F5F7] dark:hover:bg-[#2e2e32]"
        >
          <span>
            {t(
              "পূর্ণ বিবরণ দেখুন ও অনুশীলন করুন",
              "View Full Details & Practice"
            )}
          </span>
          <ArrowUpRight className="size-4 text-[#6E6E73] dark:text-[#A1A1A6]" />
        </Link>
      </div>
    </div>
  );
}

export interface WordDetailDrawerProps {
  word: Word | null;
  onClose: () => void;
}

export function WordDetailDrawer({ word, onClose }: WordDetailDrawerProps) {
  return (
    <Drawer
      open={!!word}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DrawerContent className="focus:outline-none">
        <DrawerHeader className="sr-only">
          <DrawerTitle>{word?.word || "Word Details"}</DrawerTitle>
          <DrawerDescription>
            Complete vocabulary definition, examples and pronunciation
          </DrawerDescription>
        </DrawerHeader>

        <div className="max-h-[82vh] overflow-y-auto px-1 py-1">
          {word && <SeamlessWordDrawerContent word={word} />}
        </div>
      </DrawerContent>
    </Drawer>
  );
}

export interface WordCompactRowProps {
  word: Word;
  onClick: () => void;
  showDivider?: boolean;
  isFirst?: boolean;
}

export function WordCompactRow({
  word,
  onClick,
  showDivider = false,
  isFirst = false,
}: WordCompactRowProps) {
  const { isLearned } = useLearnedWords();
  const { isBookmarked, toggleBookmark } = useBookmarkedWords();
  const learned = isLearned(word.id);
  const bookmarked = isBookmarked(word.id);
  const meaningText = word.meaningBn?.filter(Boolean).join(", ") || "";

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick();
        }
      }}
      {...(isFirst ? { "data-tour": "word-card" } : {})}
      className="relative flex items-center gap-3 px-4 py-3 min-h-[58px] active:bg-[rgba(120,120,128,0.12)] transition-colors cursor-pointer text-left select-none"
    >
      {showDivider && (
        <span
          aria-hidden="true"
          className="absolute top-0 left-4 right-0 h-[0.5px] bg-[rgba(60,60,67,0.14)] dark:bg-[rgba(84,84,88,0.5)]"
        />
      )}

      <span className="flex size-[30px] shrink-0 items-center justify-center rounded-[8px] bg-[rgba(120,120,128,0.12)] font-mono text-[12px] font-bold text-[#6E6E73] dark:text-[#A1A1A6]">
        {word.level}
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <b className="text-[16.5px] font-semibold leading-[1.3] text-[#1C1C1E] dark:text-[#F5F5F7]">
            {word.word}
          </b>
          {learned && (
            <span className="flex items-center text-[#34C759]">
              <CheckCircle className="size-4 fill-[#34C759]/20" />
            </span>
          )}
        </div>
        <span className="mt-0.5 block text-[13.5px] leading-[1.4] text-[#6E6E73] dark:text-[#A1A1A6] truncate">
          {meaningText}
          {word.wordType?.[0] && ` · ${word.wordType[0]}`}
        </span>
      </div>

      <div
        className="flex items-center gap-1.5 shrink-0"
        {...(isFirst ? { "data-tour": "card-actions" } : {})}
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleBookmark(word.id);
          }}
          className={cn(
            "flex size-9 items-center justify-center rounded-full transition-colors active:scale-90",
            bookmarked
              ? "text-[#F26419] dark:text-[#FF7A33]"
              : "text-[#AEAEB2] hover:text-[#6E6E73] dark:text-[#636366]"
          )}
          aria-label={`Bookmark ${word.word}`}
        >
          <Bookmark
            className={cn("size-5", bookmarked && "fill-current")}
          />
        </button>

        <ChevronRight className="size-4 shrink-0 text-[#AEAEB2] dark:text-[#636366]" />
      </div>
    </div>
  );
}
