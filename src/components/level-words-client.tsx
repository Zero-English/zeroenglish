"use client";

import { useMemo, useEffect, useState, useRef } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import type { Word, LevelPageSort } from "@/lib/data";
import { WordCard } from "@/components/word-card";
import {
  WordDetailDrawer,
  WordCompactRow,
  normalizeWord,
} from "@/components/word-detail-drawer";
import { LevelServerFilterBar } from "@/components/level-server-filter-bar";
import { cn } from "@/lib/utils";
import { setSelectedLevel } from "@/lib/level-store";
import { recordLastLearned } from "@/lib/last-learned-store";
import { useLanguage, useT } from "@/components/language-provider";
import { useLearnedWords } from "@/lib/use-learned-words";
import { useBookmarkedWords } from "@/lib/use-bookmarked-words";
import {
  Search,
  SearchX,
  RotateCcw,
  CheckCircle2,
  Bookmark,
  Sparkles,
  Loader2,
  ChevronDown,
} from "lucide-react";
import {
  useGuidedTour,
  GuidedTour,
  TourReplayButton,
  LEVEL_WORDS_TOUR,
} from "@/components/guided-tour";

const ITEMS_PER_PAGE = 10;

const listVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.04 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.25, ease: "easeOut" as const },
  },
};

function buildLevelQuery({
  q,
  sort,
  category,
  wordType,
  status,
}: {
  q: string;
  sort: string;
  category: string;
  wordType?: string;
  status?: string;
}): string {
  const params = new URLSearchParams();
  const query = q.trim();
  if (query) params.set("q", query);
  if (sort && sort !== "default") params.set("sort", sort);
  if (category && category !== "all") params.set("category", category);
  if (wordType && wordType !== "all") params.set("type", wordType);
  if (status && status !== "all") params.set("status", status);
  return params.toString();
}

function useTrackLevel(level: string, page: number | null) {
  useEffect(() => {
    if (page == null) return;
    const levelKey = level.toUpperCase();
    setSelectedLevel(levelKey as Parameters<typeof setSelectedLevel>[0]);
    recordLastLearned(levelKey, page);
  }, [level, page]);
}

function EmptyState({
  filtered,
  basePath,
  status,
}: {
  filtered: boolean;
  basePath: string;
  status?: string;
}) {
  const t = useT();

  let title = t("কোনো শব্দ মেলেনি", "No words found");
  let desc = t(
    "আপনার সার্চ বা ফিল্টার পরিবর্তন করে পুনরায় চেষ্টা করুন।",
    "Try adjusting your search query or reset active filters.",
  );
  let Icon = SearchX;

  if (status === "unlearned") {
    Icon = CheckCircle2;
    title = t(
      "অভিনন্দন! এই লেভেলের সব শব্দ আয়ত্ত হয়েছে",
      "All words in this level mastered!",
    );
    desc = t(
      "এই লেভেলের সব শব্দ আপনি শিখে ফেলেছেন। অন্য লেভেলে যান অথবা সব ফিল্টার মুছুন।",
      "You have mastered every word in this level. Continue to the next level or clear active filters.",
    );
  } else if (status === "learned") {
    Icon = Sparkles;
    title = t(
      "এই লেভেলে এখনও কোনো শব্দ আয়ত্ত করেননি",
      "No words mastered in this level yet",
    );
    desc = t(
      "যেকোনো শব্দ কার্ডে 'Learned' বাটনে ক্লিক করে আয়ত্ত হিসেবে চিহ্নিত করুন।",
      "Tap the 'Learned' button on any word card to mark it as mastered.",
    );
  } else if (status === "bookmarked") {
    Icon = Bookmark;
    title = t(
      "এই লেভেলে কোনো সংরক্ষিত শব্দ নেই",
      "No saved words in this level",
    );
    desc = t(
      "ভবিষ্যতে অনুশীলনের জন্য শব্দ কার্ডের বুকমার্ক আইকনে ক্লিক করে সংরক্ষণ করতে পারেন।",
      "Bookmark words by tapping the Save icon on any card.",
    );
  } else if (!filtered) {
    title = t("এই লেভেলে কোনো শব্দ নেই", "No words in this level yet");
    desc = t(
      "শীঘ্রই এই লেভেলে নতুন শব্দ যুক্ত করা হবে।",
      "New words will be added to this level soon.",
    );
  }

  return (
    <div className="my-10 rounded-[28px] border border-black/[0.06] bg-white p-8 text-center shadow-[0_2px_12px_rgba(0,0,0,0.03),0_24px_48px_-12px_rgba(0,0,0,0.06)] dark:border-white/[0.08] dark:bg-[#1c1c1e] sm:p-12">
      <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-[20px] bg-[#f1f1ef] text-[#242423] dark:bg-[#252528] dark:text-[#f3f3f2]">
        <Icon className="size-7" />
      </div>
      <h3 className="text-base font-bold text-[#242423] dark:text-[#f3f3f2] sm:text-lg">
        {title}
      </h3>
      <p className="mx-auto mt-1.5 max-w-sm text-xs text-[#242423]/60 dark:text-zinc-400 sm:text-sm">
        {desc}
      </p>
      {filtered && (
        <div className="mt-5">
          <Link
            href={basePath}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#242423] px-5 py-2 text-xs font-semibold text-white transition-all hover:bg-black active:scale-95 dark:bg-white dark:text-[#242423] dark:hover:bg-zinc-200"
          >
            <RotateCcw className="size-3.5" />
            <span>{t("সব ফিল্টার মুছুন", "Clear All Filters")}</span>
          </Link>
        </div>
      )}
    </div>
  );
}

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
function toBnDigits(num: number | string): string {
  return String(num).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

const LEVEL_SUGGESTIONS: Record<string, string[]> = {
  A1: [
    "family",
    "water",
    "friend",
    "happy",
    "school",
    "house",
    "learn",
    "speak",
  ],
  A2: [
    "travel",
    "future",
    "important",
    "problem",
    "culture",
    "health",
    "weather",
    "simple",
  ],
  B1: [
    "opportunity",
    "decision",
    "relationship",
    "community",
    "improve",
    "environment",
    "success",
  ],
  B2: [
    "significant",
    "perspective",
    "approach",
    "sustainable",
    "efficient",
    "challenge",
    "analyze",
  ],
  C1: [
    "comprehensive",
    "phenomenon",
    "fundamental",
    "subsequent",
    "inevitable",
    "advocate",
    "synthesize",
  ],
  C2: [
    "ubiquitous",
    "ephemeral",
    "quintessential",
    "paradigm",
    "juxtaposition",
    "meticulous",
  ],
};

export interface LevelWordsClientProps {
  words: Word[];
  gradient?: string;
  level: string;
  pageNum?: number;
  serverMode?: boolean;
  totalCount?: number;
  totalPages?: number;
  categories?: string[];
  search?: string;
  sort?: LevelPageSort;
  category?: string;
  wordType?: string;
  status?: string;
  levelWordIds?: number[];
  hero?: React.ReactNode;
}

export function LevelWordsClient({
  words,
  gradient,
  level,
  pageNum = 1,
  totalCount,
  totalPages: serverTotalPages,
  categories: serverCategories,
  search = "",
  sort = "default",
  category = "all",
  wordType = "all",
  status = "all",
  levelWordIds,
  hero,
}: LevelWordsClientProps) {
  const { lang } = useLanguage();
  const t = useT();
  const upperLevel = level.toUpperCase();
  const fmt = (n: number | string) =>
    lang === "en" ? String(n) : toBnDigits(n);

  const { isLearned, learnedIds, loaded: learnedLoaded } = useLearnedWords();
  const {
    isBookmarked,
    bookmarkedIds,
    loaded: bookmarkLoaded,
  } = useBookmarkedWords();
  const storesLoaded = learnedLoaded && bookmarkLoaded;

  const suggestedWords = useMemo(() => {
    if (LEVEL_SUGGESTIONS[upperLevel]) {
      return LEVEL_SUGGESTIONS[upperLevel];
    }
    return words.slice(0, 8).map((w) => w.word);
  }, [upperLevel, words]);

  // Search State: active when search query exists or input is focused
  const [isSearchActive, setIsSearchActive] = useState(
    Boolean(search && search.trim()),
  );
  const [liveSearchQuery, setLiveSearchQuery] = useState(search || "");
  const [searchResults, setSearchResults] = useState<Word[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedWord, setSelectedWord] = useState<Word | null>(null);

  // Sync if prop changes externally
  useEffect(() => {
    if (search && search.trim()) {
      setLiveSearchQuery(search);
      setIsSearchActive(true);
    }
  }, [search]);

  // Keyboard shortcut: Escape exits search or closes drawer
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (selectedWord) {
          setSelectedWord(null);
        } else if (isSearchActive) {
          setLiveSearchQuery("");
          setIsSearchActive(false);
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isSearchActive, selectedWord]);

  // Live Debounced Search API scoped to this CEFR level
  useEffect(() => {
    const q = liveSearchQuery.trim();
    if (!isSearchActive || !q) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/v1/words/browse?level=${encodeURIComponent(upperLevel)}&search=${encodeURIComponent(q)}&limit=40`,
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
        console.error("Level search error:", err);
      } finally {
        setIsSearching(false);
      }
    }, 180);

    return () => clearTimeout(timer);
  }, [liveSearchQuery, isSearchActive, upperLevel]);

  // View Mode: default to "compact", synced with localStorage
  const [viewMode, setViewMode] = useState<"compact" | "cards">(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("zero_vocab_view_mode");
      if (saved === "compact" || saved === "cards") return saved;
    }
    return "compact";
  });

  const handleViewModeChange = (mode: "compact" | "cards") => {
    setViewMode(mode);
    if (typeof window !== "undefined") {
      localStorage.setItem("zero_vocab_view_mode", mode);
    }
  };

  const {
    isOpen: isTourOpen,
    currentStepIndex: tourStepIndex,
    nextStep: tourNext,
    prevStep: tourPrev,
    closeTour,
    startTour,
  } = useGuidedTour(LEVEL_WORDS_TOUR);

  // Local cache of word objects, initialized with server-provided words
  const [wordsCache, setWordsCache] = useState<Map<number, Word>>(() => {
    const map = new Map<number, Word>();
    for (const w of words) map.set(w.id, w);
    return map;
  });

  useEffect(() => {
    setWordsCache((prev) => {
      let changed = false;
      const next = new Map(prev);
      for (const w of words) {
        if (!next.has(w.id)) {
          next.set(w.id, w);
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [words]);

  const isStatusFilterActive = status !== "all";
  const hasOtherFilters =
    Boolean(search.trim()) ||
    category !== "all" ||
    wordType !== "all" ||
    sort !== "default";

  // When filtering by study status without server-side search/category filters,
  // we filter against the entire level's word ID sequence.
  const matchingIds = useMemo(() => {
    if (
      !isStatusFilterActive ||
      hasOtherFilters ||
      !levelWordIds ||
      levelWordIds.length === 0
    ) {
      return null;
    }
    if (!storesLoaded) return null;
    if (status === "unlearned") {
      return levelWordIds.filter((id) => !learnedIds.has(String(id)));
    }
    if (status === "learned") {
      return levelWordIds.filter((id) => learnedIds.has(String(id)));
    }
    if (status === "bookmarked") {
      return levelWordIds.filter((id) => bookmarkedIds.has(String(id)));
    }
    return levelWordIds;
  }, [
    isStatusFilterActive,
    hasOtherFilters,
    levelWordIds,
    storesLoaded,
    status,
    learnedIds,
    bookmarkedIds,
  ]);

  // Infinite Scroll State
  const [loadedWords, setLoadedWords] = useState<Word[]>(words);
  const [scrollPage, setScrollPage] = useState(pageNum ?? 1);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const loadingRef = useRef(false);
  const [visibleStatusCount, setVisibleStatusCount] = useState(ITEMS_PER_PAGE);

  useTrackLevel(level, scrollPage);

  // Reset infinite scroll state when filter parameters or base words change
  useEffect(() => {
    setLoadedWords(words);
    setScrollPage(1);
    setVisibleStatusCount(ITEMS_PER_PAGE);
  }, [words, level, sort, category, wordType, status, search]);

  const total =
    matchingIds !== null ? matchingIds.length : (totalCount ?? words.length);

  const hasMore =
    matchingIds !== null
      ? visibleStatusCount < matchingIds.length
      : loadedWords.length < total;

  const basePath = `/vocabulary/${level.toLowerCase()}`;

  const visibleIds = useMemo(() => {
    if (matchingIds === null) return null;
    return matchingIds.slice(0, visibleStatusCount);
  }, [matchingIds, visibleStatusCount]);

  const missingIds = useMemo(() => {
    if (!visibleIds) return [];
    return visibleIds.filter((id) => !wordsCache.has(id));
  }, [visibleIds, wordsCache]);

  const [fetching, setFetching] = useState(false);

  useEffect(() => {
    if (missingIds.length === 0) return;
    let active = true;
    setFetching(true);

    fetch(`/api/v1/words/by-ids?ids=${missingIds.join(",")}`)
      .then((res) => res.json())
      .then((data) => {
        if (!active || !data?.data) return;
        setWordsCache((prev) => {
          const next = new Map(prev);
          for (const w of data.data) next.set(w.id, w);
          return next;
        });
      })
      .catch((err) => {
        console.error("Failed to fetch words by ids:", err);
      })
      .finally(() => {
        if (active) setFetching(false);
      });

    return () => {
      active = false;
    };
  }, [missingIds]);

  const displayedWords = useMemo(() => {
    if (matchingIds !== null) {
      if (!visibleIds || visibleIds.length === 0) return [];
      return visibleIds
        .map((id) => wordsCache.get(id))
        .filter((w): w is Word => Boolean(w));
    }

    if (
      !storesLoaded &&
      (status === "learned" ||
        status === "unlearned" ||
        status === "bookmarked")
    ) {
      return loadedWords;
    }
    if (status === "learned") return loadedWords.filter((w) => isLearned(w.id));
    if (status === "unlearned") return loadedWords.filter((w) => !isLearned(w.id));
    if (status === "bookmarked") return loadedWords.filter((w) => isBookmarked(w.id));
    return loadedWords;
  }, [
    matchingIds,
    visibleIds,
    wordsCache,
    storesLoaded,
    status,
    loadedWords,
    isLearned,
    isBookmarked,
  ]);

  // Load next batch of 10 items directly from DB / API
  const loadMore = async () => {
    if (loadingRef.current || !hasMore || isSearchActive) return;

    if (matchingIds !== null) {
      setVisibleStatusCount((prev) =>
        Math.min(prev + ITEMS_PER_PAGE, matchingIds.length),
      );
      return;
    }

    loadingRef.current = true;
    setIsLoadingMore(true);

    try {
      const nextPage = scrollPage + 1;
      const params = new URLSearchParams({
        level: upperLevel,
        page: String(nextPage),
        limit: String(ITEMS_PER_PAGE),
      });
      if (sort && sort !== "default") params.set("sort", sort);
      if (category && category !== "all") params.set("category", category);
      if (wordType && wordType !== "all") params.set("wordType", wordType);
      if (search && search.trim()) params.set("search", search.trim());

      const res = await fetch(`/api/v1/words/browse?${params.toString()}`);
      if (res.ok) {
        const json = await res.json();
        const newWords: Word[] = Array.isArray(json.data)
          ? json.data
          : Array.isArray(json.words)
            ? json.words
            : [];

        if (newWords.length > 0) {
          setLoadedWords((prev) => {
            const existingIds = new Set(prev.map((w) => w.id));
            const uniqueNew = newWords.filter((w) => !existingIds.has(w.id));
            return [...prev, ...uniqueNew];
          });
          setWordsCache((prev) => {
            const next = new Map(prev);
            for (const w of newWords) next.set(w.id, w);
            return next;
          });
          setScrollPage(nextPage);
        }
      }
    } catch (err) {
      console.error("Failed to load more words:", err);
    } finally {
      setIsLoadingMore(false);
      loadingRef.current = false;
    }
  };

  const remainingWords = Math.max(0, total - displayedWords.length);
  const nextBatchCount = Math.min(ITEMS_PER_PAGE, remainingWords);

  const isLoadingWords =
    (isStatusFilterActive && !hasOtherFilters && !storesLoaded) ||
    (matchingIds !== null && fetching && displayedWords.length === 0);

  const categories =
    serverCategories ??
    Array.from(new Set(words.map((w) => w.category).filter(Boolean))).sort();
  const hasFilters =
    Boolean(search.trim()) ||
    sort !== "default" ||
    category !== "all" ||
    wordType !== "all" ||
    status !== "all";

  return (
    <div>
      {/* Smooth Collapsing Hero Section */}
      <AnimatePresence initial={false}>
        {!isSearchActive && hero && (
          <motion.div
            key="level-hero"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0, overflow: "hidden" }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            {hero}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Search Bar / Filter Bar (Smoothly glides to top when Hero collapses) */}
      <motion.div
        layout="position"
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        className={cn(isSearchActive ? "pt-2 sm:pt-4" : "pt-0")}
      >
        <div data-tour="filter-bar">
          <LevelServerFilterBar
            basePath={basePath}
            search={search}
            sort={sort}
            category={category}
            categories={categories}
            wordType={wordType}
            status={status}
            viewMode={viewMode}
            onViewModeChange={handleViewModeChange}
            isSearchActive={isSearchActive}
            onSearchActiveChange={setIsSearchActive}
            searchQuery={liveSearchQuery}
            onSearchQueryChange={setLiveSearchQuery}
          />
        </div>
      </motion.div>

      {/* ========================================================
          CONDITIONAL RENDERING:
          IF SEARCH ACTIVE -> ONLY SHOW CLEAN SEARCH RESULTS / PROMPT
          IF IDLE -> SHOW REGULAR LEVEL WORDS, SKELETON, PAGINATION
         ======================================================== */}
      {isSearchActive ? (
        <div className="space-y-3.5 pt-1">
          {!liveSearchQuery.trim() ? (
            /* Clean Empty Search Prompt with Level Suggestions */
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-3.5"
            >
              {/* Minimal iOS Search Card */}
              <div className="rounded-[22px] bg-white p-6 sm:p-7 text-center shadow-[0_1px_2px_rgba(16,24,40,0.04)] ring-1 ring-black/[0.04] dark:bg-[#1C1C1E] dark:ring-white/[0.06]">
                <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-[rgba(120,120,128,0.08)] text-[#6E6E73] dark:bg-[rgba(120,120,128,0.18)] dark:text-[#A1A1A6]">
                  <Search className="size-5.5 stroke-[2.2]" />
                </div>
                <h3 className="mt-3 text-[16.5px] font-semibold text-[#1C1C1E] dark:text-[#F5F5F7]">
                  {t(
                    `${upperLevel} শব্দভাণ্ডারে খুঁজুন`,
                    `Search ${upperLevel} Vocabulary`,
                  )}
                </h3>
                <p className="mt-1 text-[13px] sm:text-[13.5px] leading-relaxed text-[#6E6E73] dark:text-[#A1A1A6] max-w-sm mx-auto">
                  {t(
                    "যেকোনো ইংরেজি শব্দ বা বাংলা অর্থ লিখুন — সাথে সাথে ফলাফল দেখতে পাবেন।",
                    "Type an English word or Bangla meaning to see instant results.",
                  )}
                </p>
              </div>
            </motion.div>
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
                {fmt(searchResults.length)}{" "}
                {t("টি ফলাফল পাওয়া গেছে", `results found in ${upperLevel}`)}
              </div>

              {viewMode === "compact" ? (
                <div className="rounded-[20px] bg-white overflow-hidden shadow-[0_1px_2px_rgba(16,24,40,0.04)] dark:bg-[#1C1C1E]">
                  {searchResults.map((word, idx) => (
                    <WordCompactRow
                      key={word.id}
                      word={normalizeWord(word)}
                      onClick={() => setSelectedWord(normalizeWord(word))}
                      showDivider={idx > 0}
                    />
                  ))}
                </div>
              ) : (
                <div className="space-y-4">
                  {searchResults.map((word, idx) => (
                    <WordCard
                      key={word.id}
                      word={normalizeWord(word)}
                      gradient={gradient}
                      isFirst={idx === 0}
                    />
                  ))}
                </div>
              )}
            </motion.div>
          ) : (
            /* Empty Search Results */
            <div className="rounded-[22px] bg-white p-6 sm:p-8 text-center shadow-[0_1px_2px_rgba(16,24,40,0.04)] ring-1 ring-black/[0.04] dark:bg-[#1C1C1E] dark:ring-white/[0.06]">
              <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-[rgba(120,120,128,0.08)] text-[#8E8E93] dark:bg-[rgba(120,120,128,0.18)] dark:text-[#98989D]">
                <SearchX className="size-5.5 stroke-[2.2]" />
              </div>
              <b className="mt-3 block text-[16px] font-semibold text-[#1C1C1E] dark:text-[#F5F5F7]">
                {t(
                  `"${liveSearchQuery}" এর জন্য কোনো শব্দ মেলেনি`,
                  `No words found for "${liveSearchQuery}" in ${upperLevel}`,
                )}
              </b>
              <p className="mt-1 text-[13px] text-[#6E6E73] dark:text-[#A1A1A6] max-w-xs mx-auto leading-relaxed">
                {t(
                  "বানান সঠিক আছে কিনা দেখুন অথবা অন্য শব্দ দিয়ে চেষ্টা করুন।",
                  "Check your spelling or try another search term.",
                )}
              </p>
            </div>
          )}
        </div>
      ) : isLoadingWords ? (
        viewMode === "compact" ? (
          <div className="rounded-[20px] bg-white overflow-hidden shadow-[0_1px_2px_rgba(16,24,40,0.04)] dark:bg-[#1C1C1E] divide-y divide-[rgba(60,60,67,0.14)] dark:divide-[rgba(84,84,88,0.5)]">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="flex items-center gap-3 px-4 py-3 min-h-[58px] animate-pulse"
              >
                <div className="size-[30px] rounded-[8px] bg-[#f1f1ef] dark:bg-[#252528] shrink-0" />
                <div className="flex-1 space-y-1.5 min-w-0">
                  <div className="h-4 w-28 rounded-md bg-[#f1f1ef] dark:bg-[#252528]" />
                  <div className="h-3.5 w-44 rounded-md bg-[#f1f1ef] dark:bg-[#252528]" />
                </div>
                <div className="size-8 rounded-full bg-[#f1f1ef] dark:bg-[#252528] shrink-0" />
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="animate-pulse rounded-[22px] border border-black/[0.06] bg-white p-5 shadow-xs dark:border-white/[0.08] dark:bg-[#1c1c1e] sm:rounded-[26px] sm:p-6"
              >
                <div className="flex items-center gap-3">
                  <div className="size-9 rounded-full bg-[#f1f1ef] dark:bg-[#252528]" />
                  <div className="h-6 w-32 rounded-full bg-[#f1f1ef] dark:bg-[#252528]" />
                  <div className="h-5 w-16 rounded-full bg-[#f1f1ef] dark:bg-[#252528]" />
                </div>
                <div className="mt-4 h-16 rounded-[18px] bg-[#f1f1ef] dark:bg-[#252528]" />
                <div className="mt-3 h-4 w-3/4 rounded-full bg-[#f1f1ef] dark:bg-[#252528]" />
              </div>
            ))}
          </div>
        )
      ) : displayedWords.length === 0 ? (
        <EmptyState filtered={hasFilters} basePath={basePath} status={status} />
      ) : (
        <>
          {viewMode === "compact" ? (
            <div className="rounded-[20px] bg-white overflow-hidden shadow-[0_1px_2px_rgba(16,24,40,0.04)] dark:bg-[#1C1C1E]">
              {displayedWords.map((word, index) => (
                <WordCompactRow
                  key={`${word.id}-${word.word}`}
                  word={word}
                  onClick={() => setSelectedWord(word)}
                  showDivider={index > 0}
                  isFirst={index === 0}
                />
              ))}
            </div>
          ) : (
            <motion.div
              key={`server-${level}-${search}-${sort}-${category}-${wordType}-${status}`}
              variants={listVariants}
              initial="hidden"
              animate="show"
              className="space-y-4"
            >
              {displayedWords.map((word, index) => (
                <motion.div
                  key={`${word.id}-${word.word}`}
                  variants={itemVariants}
                >
                  <WordCard
                    word={word}
                    gradient={gradient}
                    isFirst={index === 0}
                  />
                </motion.div>
              ))}
            </motion.div>
          )}

          {/* Showing counter badge & Guide Replay */}
          <div
            data-tour="pagination"
            className="mt-8 mb-4 flex items-center justify-center gap-2"
          >
            <span className="rounded-full bg-[#242423]/[0.05] px-4 py-1.5 text-xs font-semibold text-[#242423]/70 dark:bg-white/[0.06] dark:text-zinc-300">
              {t(
                `মোট ${fmt(total)}টির মধ্যে ${fmt(displayedWords.length)}টি দেখানো হচ্ছে`,
                `Showing ${fmt(displayedWords.length)} of ${fmt(total)}`,
              )}
            </span>
            <TourReplayButton onReplay={startTour} />
          </div>

          {/* Fetch Next 10 Words Button / Completion Badge */}
          {hasMore ? (
            <div className="my-6 sm:my-8 flex flex-col items-center justify-center gap-2">
              <button
                type="button"
                onClick={loadMore}
                disabled={isLoadingMore || fetching}
                className="group relative inline-flex items-center justify-center gap-2.5 rounded-full bg-[#1C1C1E] px-6 py-2.5 sm:py-3 text-[13.5px] sm:text-[14px] font-semibold text-white shadow-[0_2px_8px_rgba(0,0,0,0.08),0_1px_2px_rgba(0,0,0,0.04)] transition-all hover:bg-black hover:shadow-[0_4px_16px_rgba(0,0,0,0.12)] active:scale-[0.97] disabled:pointer-events-none disabled:opacity-60 dark:bg-[#F5F5F7] dark:text-[#1C1C1E] dark:hover:bg-white dark:shadow-[0_2px_12px_rgba(0,0,0,0.2)]"
              >
                {isLoadingMore || fetching ? (
                  <>
                    <Loader2 className="size-4 animate-spin text-current" />
                    <span>{t("শব্দ লোড হচ্ছে…", "Loading words…")}</span>
                  </>
                ) : (
                  <>
                    <span>
                      {t(
                        `পরবর্তী ${fmt(nextBatchCount)}টি শব্দ দেখুন`,
                        `Load Next ${nextBatchCount} Words`,
                      )}
                    </span>
                    <span className="flex size-5 items-center justify-center rounded-full bg-white/20 text-white transition-transform duration-200 group-hover:translate-y-0.5 dark:bg-black/15 dark:text-[#1C1C1E]">
                      <ChevronDown className="size-3.5 stroke-[2.5]" />
                    </span>
                  </>
                )}
              </button>

              {remainingWords > 0 && (
                <span className="text-[12px] font-medium text-[#6E6E73] dark:text-[#A1A1A6]">
                  {t(
                    `আর ${fmt(remainingWords)}টি শব্দ বাকি আছে`,
                    `${fmt(remainingWords)} words remaining`,
                  )}
                </span>
              )}
            </div>
          ) : displayedWords.length > 0 ? (
            <div className="my-6 sm:my-8 flex items-center justify-center text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-black/[0.04] px-4 py-1.5 text-[12px] font-medium text-[#6E6E73] dark:bg-white/[0.05] dark:text-[#A1A1A6]">
                <CheckCircle2 className="size-3.5 text-emerald-500" />
                {t(
                  `এই লেভেলের সব ${fmt(total)}টি শব্দ লোড হয়েছে`,
                  `All ${fmt(total)} words loaded for this level`,
                )}
              </span>
            </div>
          ) : null}
        </>
      )}

      <GuidedTour
        config={LEVEL_WORDS_TOUR}
        isOpen={isTourOpen}
        currentStepIndex={tourStepIndex}
        onNext={tourNext}
        onPrev={tourPrev}
        onClose={closeTour}
      />

      {/* Reusable Word Details Sheet Dialog */}
      <WordDetailDrawer
        word={selectedWord}
        onClose={() => setSelectedWord(null)}
      />
    </div>
  );
}
