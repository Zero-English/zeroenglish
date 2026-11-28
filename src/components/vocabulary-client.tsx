"use client";

import { useMemo, useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  Bookmark,
  Check,
  CheckCircle,
  ChevronRight,
  Search,
  Volume2,
  Loader2,
  ArrowUpRight,
} from "lucide-react";
import { useLearnedWords } from "@/lib/use-learned-words";
import { useBookmarkedWords } from "@/lib/use-bookmarked-words";
import { useDailyGoal } from "@/lib/use-daily-goal";
import { useTTS } from "@/lib/use-speak";
import { useLanguage, useT } from "@/components/language-provider";
import { cn } from "@/lib/utils";
import type { VocabularyFacets, Word } from "@/lib/data";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
} from "@/components/ui/drawer";

/* Prototype iOS 26 Design Tokens */
const GROUP =
  "rounded-[20px] bg-white overflow-hidden shadow-[0_1px_2px_rgba(16,24,40,0.04)] dark:bg-[#1C1C1E]";
const CARD =
  "rounded-[22px] bg-white p-[18px] shadow-[0_1px_2px_rgba(16,24,40,0.04)] dark:bg-[#1C1C1E]";

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
function toBnDigits(num: number | string): string {
  return String(num).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

const CEFR_LEVELS = [
  {
    code: "A1",
    bn: "শিক্ষানবিশ",
    en: "Beginner",
    defaultTotal: 850,
    badgeClass:
      "bg-[#DCFCE7] text-[#166534] dark:bg-[rgba(52,199,89,0.18)] dark:text-[#4ADE80]",
    recommended: true,
  },
  {
    code: "A2",
    bn: "প্রাথমিক",
    en: "Elementary",
    defaultTotal: 950,
    badgeClass:
      "bg-[#DBEAFE] text-[#1E40AF] dark:bg-[rgba(47,128,237,0.2)] dark:text-[#60A5FA]",
    recommended: false,
  },
  {
    code: "B1",
    bn: "মধ্যবর্তী",
    en: "Intermediate",
    defaultTotal: 1100,
    badgeClass:
      "bg-[#FEF3C7] text-[#92400E] dark:bg-[rgba(224,161,0,0.22)] dark:text-[#FBBF24]",
    recommended: false,
  },
  {
    code: "B2",
    bn: "উচ্চ-মধ্যবর্তী",
    en: "Upper Intermediate",
    defaultTotal: 1050,
    badgeClass:
      "bg-[#FFE4E6] text-[#9F1239] dark:bg-[rgba(229,72,77,0.2)] dark:text-[#FB7185]",
    recommended: false,
  },
  {
    code: "C1",
    bn: "উন্নত",
    en: "Advanced",
    defaultTotal: 1050,
    badgeClass:
      "bg-[#EDE9FE] text-[#5B21B6] dark:bg-[rgba(124,92,252,0.22)] dark:text-[#A78BFA]",
    recommended: false,
  },
];

const POPULAR_SEARCHES = [
  "beautiful",
  "important",
  "learn",
  "speak",
  "question",
  "happy",
  "family",
  "friend",
  "difficult",
];

const normalizeWord = (
  w: Partial<Word> & { id: number; word: string },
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

function SeamlessWordDrawerContent({ word }: { word: Word }) {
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
    [word.meaningBn],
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
      ),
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
                : "bg-[#f1f1ef] text-[#242423]/60 hover:bg-[#e7e7e4] hover:text-[#242423] dark:bg-[#252528] dark:text-zinc-400 dark:hover:bg-[#2e2e32] dark:hover:text-zinc-200",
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
                : "bg-[#f1f1ef] text-[#242423]/60 hover:bg-[#e7e7e4] hover:text-[#242423] dark:bg-[#252528] dark:text-zinc-400 dark:hover:bg-[#2e2e32] dark:hover:text-zinc-200",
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
                  "mt-2.5 border-t border-black/[0.05] pt-2.5 dark:border-white/[0.06]",
              )}
            >
              {word.definitionBn}
            </p>
          )}
        </div>
      )}

      {/* English Definition & Example */}
      {(word.definitionEn ||
        (word.examplesEn && word.examplesEn.length > 0)) && (
        <div className="mt-3.5 space-y-2.5">
          {word.definitionEn && (
            <p className="text-[14px] leading-relaxed text-[#242423]/80 dark:text-zinc-200 sm:text-[14.5px]">
              {word.definitionEn}
            </p>
          )}

          {word.examplesEn && word.examplesEn.length > 0 && (
            <div className="rounded-[16px] bg-[#f8f8f6] p-3.5 ring-1 ring-black/[0.04] dark:bg-white/[0.04] dark:ring-white/[0.06]">
              <p className="text-[13.5px] leading-relaxed text-[#242423]/90 dark:text-zinc-200">
                &ldquo;
                {renderHighlightedSentence(word.examplesEn[0], word.word)}
                &rdquo;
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
      {((word.synonyms?.length ?? 0) > 0 ||
        (word.antonyms?.length ?? 0) > 0) && (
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
              "View Full Details & Practice",
            )}
          </span>
          <ArrowUpRight className="size-4 text-[#6E6E73] dark:text-[#A1A1A6]" />
        </Link>
      </div>
    </div>
  );
}

export interface VocabularyClientProps {
  serverMode?: boolean;
  facets?: VocabularyFacets;
}

export function VocabularyClient({ facets }: VocabularyClientProps) {
  const { lang } = useLanguage();
  const t = useT();

  const {
    learnedIds,
    toggleLearned,
    isLearned,
    loaded: learnedLoaded,
  } = useLearnedWords();
  const { bookmarkedIds, toggleBookmark, isBookmarked } = useBookmarkedWords();
  const { dailyGoal, loaded: goalLoaded } = useDailyGoal();

  // Search State
  const [isSearchActive, setIsSearchActive] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Word[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedWord, setSelectedWord] = useState<Word | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);

  // Keyboard shortcut: Escape exits search or closes modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (selectedWord) {
          setSelectedWord(null);
        } else if (isSearchActive) {
          setSearchQuery("");
          setIsSearchActive(false);
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isSearchActive, selectedWord]);

  // Live Debounced Search API
  useEffect(() => {
    const q = searchQuery.trim();
    if (!isSearchActive || !q) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/v1/words/browse?search=${encodeURIComponent(q)}&limit=30`,
        );
        if (res.ok) {
          const json = await res.json();
          const items: Word[] = Array.isArray(json.data)
            ? json.data
            : Array.isArray(json.words)
              ? json.words
              : [];
          setSearchResults(items);
        }
      } catch (err) {
        console.error("Search error:", err);
      } finally {
        setIsSearching(false);
      }
    }, 180);

    return () => clearTimeout(timer);
  }, [searchQuery, isSearchActive]);

  // Format localized numbers
  const fmtNum = (num: number | string) =>
    lang === "en" ? String(num) : toBnDigits(num);

  // Aggregate stats from facets
  const totalWords = facets?.totalWords ?? 5000;
  const totalLearned = learnedIds.size;
  const activeDailyGoal = goalLoaded ? dailyGoal : 15;

  // Level totals map
  const levelTotals = useMemo(() => {
    const map = new Map<string, number>();
    if (facets?.groups) {
      for (const group of facets.groups) {
        for (const lv of group.levels) {
          const current = map.get(lv.level.toUpperCase()) ?? 0;
          map.set(lv.level.toUpperCase(), current + lv.total);
        }
      }
    }
    return map;
  }, [facets]);

  // Levels with real/default stats
  const levelItems = useMemo(() => {
    return CEFR_LEVELS.map((lvl) => {
      const total = levelTotals.get(lvl.code) || lvl.defaultTotal;
      const learned = lvl.code === "A1" ? Math.min(total, totalLearned) : 0;
      const pct = total > 0 ? Math.round((learned / total) * 100) : 0;
      return {
        ...lvl,
        total,
        learned,
        pct,
      };
    });
  }, [levelTotals, totalLearned]);

  // Play audio pronunciation with SpeechSynthesis
  const playPronunciation = (text: string) => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "en-US";
      utterance.rate = 0.9;
      window.speechSynthesis.speak(utterance);
    }
  };

  return (
    <div className="min-h-dvh bg-[#F2F2F7] dark:bg-black text-[#1C1C1E] dark:text-[#F5F5F7] px-3.5 py-4 sm:px-6 sm:py-7 lg:px-8">
      <div className="mx-auto max-w-[580px] space-y-4">
        {/* ========================================================
            iOS SEARCH BAR (With Active Focus & Cancel Button)
           ======================================================== */}
        <div className="flex items-center gap-2">
          <div
            onClick={() => {
              setIsSearchActive(true);
              searchInputRef.current?.focus();
            }}
            className="relative flex-1 flex items-center min-h-[44px] rounded-[14px] bg-[rgba(120,120,128,0.12)] dark:bg-[rgba(120,120,128,0.24)] px-3 text-[#6E6E73] dark:text-[#A1A1A6] transition-all cursor-text"
          >
            <Search className="size-[19px] shrink-0 text-[#8E8E93] mr-2.5 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              placeholder={t(
                "শব্দ বা বাংলা অর্থ খুঁজুন…",
                "Search words or Bangla meaning…",
              )}
              value={searchQuery}
              onFocus={() => setIsSearchActive(true)}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-transparent text-[16px] text-[#1C1C1E] dark:text-[#F5F5F7] placeholder-[#8E8E93] outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSearchQuery("");
                  searchInputRef.current?.focus();
                }}
                className="flex size-5 shrink-0 items-center justify-center rounded-full bg-[rgba(120,120,128,0.3)] text-[#1C1C1E] dark:text-white text-xs ml-2"
                aria-label="Clear search"
              >
                ✕
              </button>
            )}
          </div>

          {isSearchActive && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setIsSearchActive(false);
              }}
              className="text-[15.5px] font-medium text-[#F26419] dark:text-[#FF7A33] px-1 active:opacity-60 transition-opacity whitespace-nowrap"
            >
              {t("বাতিল", "Cancel")}
            </button>
          )}
        </div>

        {/* ========================================================
            CONDITIONAL RENDERING:
            IF SEARCH ACTIVE -> ONLY SHOW SEARCH RESULTS
            IF IDLE -> SHOW 4-STAT, CEFR LEVELS & HOW LEVELS WORK
           ======================================================== */}
        {isSearchActive ? (
          /* ================= SEARCH RESULTS VIEW ================= */
          <div className="space-y-3.5 pt-1">
            {!searchQuery.trim() ? (
              /* Initial Search Guide & Popular Queries */
              <div className="space-y-4">
                <div>
                  <div className="text-[13px] font-semibold text-[#6E6E73] dark:text-[#A1A1A6] uppercase tracking-wider px-1 mb-2">
                    {t("জনপ্রিয় অনুসন্ধান", "Popular Searches")}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {POPULAR_SEARCHES.map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => {
                          setSearchQuery(item);
                          searchInputRef.current?.focus();
                        }}
                        className="inline-flex items-center rounded-full bg-white dark:bg-[#1C1C1E] px-3.5 py-1.5 text-[14px] font-medium text-[#1C1C1E] dark:text-[#F5F5F7] shadow-xs active:scale-95 transition-transform"
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>

                <div className={CARD}>
                  <div className="text-center py-5">
                    <div className="text-[34px] mb-2">📖</div>
                    <b className="block text-[17px] font-semibold text-[#1C1C1E] dark:text-[#F5F5F7]">
                      {t(
                        "অনুসন্ধান শুরু করতে টাইপ করুন",
                        "Type to Search Words",
                      )}
                    </b>
                    <p className="mt-1.5 text-[14px] text-[#6E6E73] dark:text-[#A1A1A6] max-w-xs mx-auto leading-[1.5]">
                      {t(
                        "ইংরেজি শব্দ বা বাংলা অর্থ লিখুন — ৫,০০০+ শব্দভাণ্ডার থেকে সাথে সাথে ফলাফল পাবেন।",
                        "Search English words or Bangla meanings across the 5,000+ CEFR vocabulary.",
                      )}
                    </p>
                  </div>
                </div>
              </div>
            ) : isSearching ? (
              /* Loading State */
              <div className={CARD}>
                <div className="py-8 text-center text-[#6E6E73] dark:text-[#A1A1A6] text-[14.5px]">
                  {t("খোঁজা হচ্ছে…", "Searching…")}
                </div>
              </div>
            ) : searchResults.length > 0 ? (
              /* Search Results List */
              <div>
                <div className="text-[13px] text-[#6E6E73] dark:text-[#A1A1A6] px-1 mb-2">
                  {fmtNum(searchResults.length)}{" "}
                  {t("টি ফলাফল পাওয়া গেছে", "results found")}
                </div>

                <div className={GROUP}>
                  {searchResults.map((w, idx) => {
                    const learned = isLearned(w.id);
                    const bookmarked = isBookmarked(w.id);
                    const meaningText =
                      w.meaningBn?.filter(Boolean).join(", ") || "";

                    return (
                      <div
                        key={w.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => setSelectedWord(normalizeWord(w))}
                        className="relative flex items-center gap-3 px-4 py-3 min-h-[58px] active:bg-[rgba(120,120,128,0.12)] transition-colors cursor-pointer text-left"
                      >
                        {idx > 0 && (
                          <span
                            aria-hidden="true"
                            className="absolute top-0 left-4 right-0 h-[0.5px] bg-[rgba(60,60,67,0.14)] dark:bg-[rgba(84,84,88,0.5)]"
                          />
                        )}

                        <span className="flex size-[30px] shrink-0 items-center justify-center rounded-[8px] bg-[rgba(120,120,128,0.12)] font-mono text-[12px] font-bold text-[#6E6E73] dark:text-[#A1A1A6]">
                          {w.level}
                        </span>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <b className="text-[16.5px] font-semibold leading-[1.3] text-[#1C1C1E] dark:text-[#F5F5F7]">
                              {w.word}
                            </b>
                            {learned && (
                              <span className="flex items-center text-[#34C759]">
                                <CheckCircle className="size-4 fill-[#34C759]/20" />
                              </span>
                            )}
                          </div>
                          <span className="mt-0.5 block text-[13.5px] leading-[1.4] text-[#6E6E73] dark:text-[#A1A1A6] truncate">
                            {meaningText}
                            {w.wordType?.[0] && ` · ${w.wordType[0]}`}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleBookmark(w.id);
                            }}
                            className={cn(
                              "flex size-9 items-center justify-center rounded-full transition-colors active:scale-90",
                              bookmarked
                                ? "text-[#F26419] dark:text-[#FF7A33]"
                                : "text-[#AEAEB2] hover:text-[#6E6E73] dark:text-[#636366]",
                            )}
                            aria-label={`Bookmark ${w.word}`}
                          >
                            <Bookmark
                              className={cn(
                                "size-5",
                                bookmarked && "fill-current",
                              )}
                            />
                          </button>

                          <ChevronRight className="size-4 shrink-0 text-[#AEAEB2] dark:text-[#636366]" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* Empty Search Results */
              <div className={CARD}>
                <div className="p-6 text-center">
                  <div className="text-[30px] mb-2">🔍</div>
                  <b className="block text-[16px] text-[#1C1C1E] dark:text-[#F5F5F7]">
                    {t(
                      `কোনো শব্দ পাওয়া যায়নি — "${searchQuery}"`,
                      `No words found for "${searchQuery}"`,
                    )}
                  </b>
                  <p className="mt-1 text-[13.5px] text-[#6E6E73] dark:text-[#A1A1A6]">
                    {t(
                      "ইংরেজি বা বাংলা বানান চেক করে আবার চেষ্টা করুন।",
                      "Check spelling or try searching another word.",
                    )}
                  </p>
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="mt-3.5 inline-flex items-center rounded-full bg-[rgba(120,120,128,0.16)] px-4 py-1.5 text-[13px] font-semibold text-[#1C1C1E] dark:text-[#F5F5F7]"
                  >
                    {t("সার্চ মুছুন", "Clear Search")}
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          /* ================= NORMAL IDLE VIEW ================= */
          <>
            {/* 4-Metric Stat Row */}
            <div className="rounded-[20px] bg-white dark:bg-[#1C1C1E] p-3.5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] grid grid-cols-4 divide-x divide-[rgba(60,60,67,0.14)] dark:divide-[rgba(84,84,88,0.5)] text-center">
              <div className="px-1">
                <div className="text-[19px] font-bold tracking-tight text-[#1C1C1E] dark:text-[#F5F5F7] tabular-nums">
                  {fmtNum(5)}
                </div>
                <div className="text-[12px] text-[#6E6E73] dark:text-[#A1A1A6] mt-0.5 truncate">
                  {t("লেভেল", "Levels")}
                </div>
              </div>
              <div className="px-1">
                <div className="text-[19px] font-bold tracking-tight text-[#1C1C1E] dark:text-[#F5F5F7] tabular-nums">
                  {fmtNum(totalWords.toLocaleString())}
                </div>
                <div className="text-[12px] text-[#6E6E73] dark:text-[#A1A1A6] mt-0.5 truncate">
                  {t("মোট শব্দ", "Total Words")}
                </div>
              </div>
              <div className="px-1">
                <div className="text-[19px] font-bold tracking-tight text-[#1C1C1E] dark:text-[#F5F5F7] tabular-nums">
                  {learnedLoaded ? fmtNum(totalLearned.toLocaleString()) : "…"}
                </div>
                <div className="text-[12px] text-[#6E6E73] dark:text-[#A1A1A6] mt-0.5 truncate">
                  {t("শেখা হয়েছে", "Learned")}
                </div>
              </div>
              <div className="px-1">
                <div className="text-[19px] font-bold tracking-tight text-[#1C1C1E] dark:text-[#F5F5F7] tabular-nums">
                  {fmtNum(activeDailyGoal)}
                </div>
                <div className="text-[12px] text-[#6E6E73] dark:text-[#A1A1A6] mt-0.5 truncate">
                  {t("দৈনিক লক্ষ্য", "Daily Goal")}
                </div>
              </div>
            </div>

            {/* CEFR Level Group */}
            <div>
              <div className="flex items-baseline justify-between mx-0.5 mb-2.5">
                <h2 className="text-[18px] font-bold tracking-[-0.015em] text-[#1C1C1E] dark:text-[#F5F5F7]">
                  {t("CEFR লেভেল বেছে নিন", "Choose CEFR Level")}
                </h2>
              </div>

              <div className={GROUP}>
                {levelItems.map((lvl, idx) => (
                  <div key={lvl.code}>
                    <Link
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
                          {fmtNum(lvl.learned)} / {fmtNum(lvl.total)}{" "}
                          {t("শব্দ শেখা হয়েছে", "words learned")}
                        </span>
                        {/* <span className="mt-1.5 block h-[5px] w-full rounded-full bg-[rgba(120,120,128,0.2)] dark:bg-[rgba(120,120,128,0.36)] overflow-hidden">
                          <i
                            className="block h-full rounded-full bg-[#F26419] dark:bg-[#FF7A33]"
                            style={{ width: `${lvl.pct}%` }}
                          />
                        </span> */}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={cn(
                            "inline-flex items-center rounded-full px-2 py-0.5 text-[12px] font-bold tabular-nums",
                            lvl.pct > 0
                              ? "bg-[#34C759]/15 text-[#34C759] dark:text-[#30D158]"
                              : "bg-[rgba(120,120,128,0.12)] text-[#6E6E73] dark:text-[#A1A1A6]",
                          )}
                        >
                          {fmtNum(lvl.pct)}%
                        </span>
                        <ChevronRight className="size-4 shrink-0 text-[#AEAEB2] dark:text-[#636366]" />
                      </div>
                    </Link>

                    {lvl.recommended && (
                      <div className="px-4 pb-2.5 pt-0.5">
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] dark:bg-[rgba(224,161,0,0.22)] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#92400E] dark:text-[#FBBF24]">
                          ⭐{" "}
                          {t(
                            "শুরু করার জন্য ভালো",
                            "Recommended for Beginners",
                          )}
                        </span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Card: How Levels Work */}
            <div className={CARD}>
              <b className="block text-[16px] font-semibold text-[#1C1C1E] dark:text-[#F5F5F7]">
                {t("লেভেল কীভাবে কাজ করে", "How CEFR Levels Work")}
              </b>
              <p className="mt-1.5 text-[14px] leading-[1.55] text-[#6E6E73] dark:text-[#A1A1A6]">
                {t(
                  "A1 থেকে C1 — প্রতিটি লেভেলে ধাপে ধাপে কঠিন শব্দ। A1 শেষ করে A2-তে যান। C2 এই প্ল্যাটফর্মে অন্তর্ভুক্ত নয়।",
                  "From A1 to C1 — words gradually increase in difficulty. Start with A1 and advance as you build vocabulary.",
                )}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {CEFR_LEVELS.map((l) => (
                  <span
                    key={l.code}
                    className={cn(
                      "inline-flex items-center rounded-full px-2.5 py-1 font-mono text-[12px] font-bold",
                      l.badgeClass,
                    )}
                  >
                    {l.code} · {t(l.bn, l.en)}
                  </span>
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      {/* ========================================================
          SHADCN / VAUL DRAGGABLE DRAWER (Word Details Sheet)
         ======================================================== */}
      <Drawer
        open={!!selectedWord}
        onOpenChange={(open) => {
          if (!open) setSelectedWord(null);
        }}
      >
        <DrawerContent className="focus:outline-none">
          <DrawerHeader className="sr-only">
            <DrawerTitle>{selectedWord?.word || "Word Details"}</DrawerTitle>
            <DrawerDescription>
              Complete vocabulary definition, examples and pronunciation
            </DrawerDescription>
          </DrawerHeader>

          <div className="max-h-[82vh] overflow-y-auto px-1 py-1">
            {selectedWord && <SeamlessWordDrawerContent word={selectedWord} />}
          </div>
        </DrawerContent>
      </Drawer>
    </div>
  );
}
