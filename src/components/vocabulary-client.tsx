"use client";

import { useMemo, useState, useEffect, useRef } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import {
  Bookmark,
  CheckCircle,
  ChevronRight,
  Search,
  SearchX,
  Sparkles,
  Loader2,
} from "lucide-react";
import { useLearnedWords } from "@/lib/use-learned-words";
import { useBookmarkedWords } from "@/lib/use-bookmarked-words";
import { useDailyGoal } from "@/lib/use-daily-goal";
import { useLanguage, useT } from "@/components/language-provider";
import { cn } from "@/lib/utils";
import type { VocabularyFacets, Word } from "@/lib/data";
import {
  WordDetailDrawer,
  WordCompactRow,
  normalizeWord,
} from "@/components/word-detail-drawer";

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
        <motion.div
          layout="position"
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="flex items-center gap-2"
        >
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
                className="flex size-5 shrink-0 items-center justify-center rounded-full bg-[rgba(120,120,128,0.3)] text-[#1C1C1E] dark:text-white text-xs ml-2 cursor-pointer transition-opacity hover:opacity-80"
                aria-label="Clear search"
              >
                ✕
              </button>
            )}
          </div>

          <AnimatePresence initial={false}>
            {isSearchActive && (
              <motion.button
                key="cancel-btn"
                initial={{ opacity: 0, x: 8, width: 0 }}
                animate={{ opacity: 1, x: 0, width: "auto" }}
                exit={{ opacity: 0, x: 8, width: 0 }}
                transition={{ duration: 0.2 }}
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setIsSearchActive(false);
                }}
                className="text-[15.5px] font-medium text-[#F26419] dark:text-[#FF7A33] px-1 sm:px-2 active:opacity-60 transition-opacity whitespace-nowrap cursor-pointer shrink-0 overflow-hidden"
              >
                {t("বাতিল", "Cancel")}
              </motion.button>
            )}
          </AnimatePresence>
        </motion.div>

        {/* ========================================================
            CONDITIONAL RENDERING:
            IF SEARCH ACTIVE -> ONLY SHOW SEARCH RESULTS
            IF IDLE -> SHOW 4-STAT, CEFR LEVELS & HOW LEVELS WORK
           ======================================================== */}
        <AnimatePresence mode="wait" initial={false}>
          {isSearchActive ? (
            /* ================= SEARCH RESULTS VIEW ================= */
            <motion.div
              key="search-view"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-3.5 pt-1"
            >
              {!searchQuery.trim() ? (
                /* Initial Search Guide & Popular Queries */
                <div className="space-y-3.5">
                  <div>
                    <div className="flex items-center gap-1.5 px-1 mb-2 text-[11.5px] font-semibold tracking-wider uppercase text-[#8E8E93] dark:text-[#98989D]">
                      <Sparkles className="size-3.5 text-amber-500" />
                      <span>{t("জনপ্রিয় অনুসন্ধান", "Popular Searches")}</span>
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
                          className="inline-flex items-center rounded-full bg-white dark:bg-[#1C1C1E] px-3.5 py-1.5 text-[13.5px] font-medium text-[#1C1C1E] dark:text-[#F5F5F7] shadow-xs ring-1 ring-black/[0.04] dark:ring-white/[0.06] active:scale-95 transition-all hover:bg-[#F2F2F7] dark:hover:bg-[#2C2C2E] cursor-pointer"
                        >
                          {item}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Minimal iOS Search Card */}
                  <div className="rounded-[22px] bg-white p-6 sm:p-7 text-center shadow-[0_1px_2px_rgba(16,24,40,0.04)] ring-1 ring-black/[0.04] dark:bg-[#1C1C1E] dark:ring-white/[0.06]">
                    <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-[rgba(120,120,128,0.08)] text-[#6E6E73] dark:bg-[rgba(120,120,128,0.18)] dark:text-[#A1A1A6]">
                      <Search className="size-5.5 stroke-[2.2]" />
                    </div>
                    <h3 className="mt-3 text-[16.5px] font-semibold text-[#1C1C1E] dark:text-[#F5F5F7]">
                      {t("শব্দভাণ্ডারে খুঁজুন", "Search 5,000+ Vocabulary")}
                    </h3>
                    <p className="mt-1 text-[13px] sm:text-[13.5px] leading-relaxed text-[#6E6E73] dark:text-[#A1A1A6] max-w-sm mx-auto">
                      {t(
                        "ইংরেজি শব্দ বা বাংলা অর্থ লিখুন — ৫,০০০+ শব্দভাণ্ডার থেকে সাথে সাথে ফলাফল পাবেন।",
                        "Search English words or Bangla meanings across all CEFR levels for instant results.",
                      )}
                    </p>
                  </div>
                </div>
              ) : isSearching ? (
                /* Loading State */
                <div className="rounded-[22px] bg-white p-8 text-center text-[#6E6E73] dark:text-[#A1A1A6] text-[14px] shadow-[0_1px_2px_rgba(16,24,40,0.04)] dark:bg-[#1C1C1E]">
                  <Loader2 className="size-5 animate-spin mx-auto mb-2 text-primary" />
                  <span>{t("খোঁজা হচ্ছে…", "Searching…")}</span>
                </div>
              ) : searchResults.length > 0 ? (
                /* Search Results List */
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-3"
                >
                  <div className="text-[13px] text-[#6E6E73] dark:text-[#A1A1A6] px-1">
                    {fmtNum(searchResults.length)}{" "}
                    {t("টি ফলাফল পাওয়া গেছে", "results found")}
                  </div>

                  <div className={GROUP}>
                    {searchResults.map((w, idx) => (
                      <WordCompactRow
                        key={w.id}
                        word={normalizeWord(w)}
                        onClick={() => setSelectedWord(normalizeWord(w))}
                        showDivider={idx > 0}
                      />
                    ))}
                  </div>
                </motion.div>
              ) : (
                /* Empty Search Results */
                <div className="rounded-[22px] bg-white p-6 sm:p-8 text-center shadow-[0_1px_2px_rgba(16,24,40,0.04)] ring-1 ring-black/[0.04] dark:bg-[#1C1C1E] dark:ring-white/[0.06]">
                  <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-[rgba(120,120,128,0.08)] text-[#8E8E93] dark:bg-[rgba(120,120,128,0.18)] dark:text-[#98989D]">
                    <SearchX className="size-5.5 stroke-[2.2]" />
                  </div>
                  <b className="mt-3 block text-[16px] font-semibold text-[#1C1C1E] dark:text-[#F5F5F7]">
                    {t(
                      `কোনো শব্দ পাওয়া যায়নি — "${searchQuery}"`,
                      `No words found for "${searchQuery}"`,
                    )}
                  </b>
                  <p className="mt-1 text-[13px] text-[#6E6E73] dark:text-[#A1A1A6] max-w-xs mx-auto leading-relaxed">
                    {t(
                      "ইংরেজি বা বাংলা বানান চেক করে আবার চেষ্টা করুন।",
                      "Check spelling or try searching another word.",
                    )}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      searchInputRef.current?.focus();
                    }}
                    className="mt-3.5 inline-flex items-center rounded-full bg-[rgba(120,120,128,0.12)] hover:bg-[rgba(120,120,128,0.18)] px-4 py-1.5 text-[13px] font-semibold text-[#1C1C1E] dark:text-[#F5F5F7] cursor-pointer active:scale-95 transition-all"
                  >
                    {t("সার্চ মুছুন", "Clear Search")}
                  </button>
                </div>
              )}
            </motion.div>
          ) : (
            /* ================= NORMAL IDLE VIEW ================= */
            <motion.div
              key="normal-view"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-4"
            >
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
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ========================================================
          SHADCN / VAUL DRAGGABLE DRAWER (Word Details Sheet)
         ======================================================== */}
      <WordDetailDrawer
        word={selectedWord}
        onClose={() => setSelectedWord(null)}
      />
    </div>
  );
}
