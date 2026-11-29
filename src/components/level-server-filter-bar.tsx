"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Search,
  SlidersHorizontal,
  X,
  Check,
  ArrowUpDown,
  Bookmark,
  CheckCircle2,
  Circle,
  Sparkles,
  Layers,
  Tags,
  RotateCcw,
  LayoutList,
  LayoutGrid,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useT } from "@/components/language-provider";
import { formatCategoryLabel } from "@/lib/category";
import { cn } from "@/lib/utils";
import type { LevelPageSort } from "@/lib/data";

const SORT_OPTIONS: {
  value: LevelPageSort;
  label: string;
  labelBn: string;
}[] = [
  { value: "default", label: "Curriculum Order", labelBn: "কারিকুলাম ক্রম" },
  { value: "az", label: "A → Z (Alphabetical)", labelBn: "A → Z" },
  { value: "za", label: "Z → A (Reverse)", labelBn: "Z → A" },
];

const POS_OPTIONS = [
  { value: "all", label: "All Types", labelBn: "সব ধরন" },
  { value: "noun", label: "Noun", labelBn: "বিশেষ্য" },
  { value: "verb", label: "Verb", labelBn: "ক্রিয়া" },
  { value: "adjective", label: "Adjective", labelBn: "বিশেষণ" },
  { value: "adverb", label: "Adverb", labelBn: "ক্রিয়াবিশেষণ" },
  { value: "preposition", label: "Preposition", labelBn: "অব্যয়" },
  { value: "conjunction", label: "Conjunction", labelBn: "সংযোজক" },
  { value: "pronoun", label: "Pronoun", labelBn: "সর্বনাম" },
] as const;

const STATUS_OPTIONS = [
  { value: "all", label: "All Words", labelBn: "সব শব্দ", icon: Sparkles },
  { value: "unlearned", label: "Needs Study", labelBn: "শেখা বাকি", icon: Circle },
  { value: "learned", label: "Mastered", labelBn: "আয়ত্ত", icon: CheckCircle2 },
  { value: "bookmarked", label: "Saved", labelBn: "সংরক্ষিত", icon: Bookmark },
] as const;

interface LevelServerFilterBarProps {
  basePath: string;
  search: string;
  sort: LevelPageSort;
  category: string;
  categories: string[];
  wordType?: string;
  status?: string;
  viewMode?: "compact" | "cards";
  onViewModeChange?: (mode: "compact" | "cards") => void;
  isSearchActive?: boolean;
  onSearchActiveChange?: (active: boolean) => void;
  searchQuery?: string;
  onSearchQueryChange?: (query: string) => void;
}

export function LevelServerFilterBar({
  basePath,
  search,
  sort,
  category,
  categories,
  wordType = "all",
  status = "all",
  viewMode = "compact",
  onViewModeChange,
  isSearchActive = false,
  onSearchActiveChange,
  searchQuery,
  onSearchQueryChange,
}: LevelServerFilterBarProps) {
  const t = useT();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState(search);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setSearchTerm(search);
  }, [search]);

  // When search active changes to true, focus input
  useEffect(() => {
    if (isSearchActive) {
      searchInputRef.current?.focus();
    }
  }, [isSearchActive]);

  // Uncommitted dialog state
  const [pending, setPending] = useState({
    sort,
    category,
    wordType,
    status,
  });

  const [seen, setSeen] = useState({
    sort,
    category,
    wordType,
    status,
  });

  if (
    seen.sort !== sort ||
    seen.category !== category ||
    seen.wordType !== wordType ||
    seen.status !== status
  ) {
    setSeen({ sort, category, wordType, status });
    setPending({ sort, category, wordType, status });
  }

  const buildHref = (next: {
    q?: string;
    sort?: string;
    category?: string;
    wordType?: string;
    status?: string;
  }) => {
    const params = new URLSearchParams();
    const q = (next.q !== undefined ? next.q : search).trim();
    if (q) params.set("q", q);

    const s = next.sort !== undefined ? next.sort : sort;
    if (s && s !== "default") params.set("sort", s);

    const c = next.category !== undefined ? next.category : category;
    if (c && c !== "all") params.set("category", c);

    const wt = next.wordType !== undefined ? next.wordType : wordType;
    if (wt && wt !== "all") params.set("type", wt);

    const st = next.status !== undefined ? next.status : status;
    if (st && st !== "all") params.set("status", st);

    const qs = params.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };

  const push = (next: {
    q?: string;
    sort?: string;
    category?: string;
    wordType?: string;
    status?: string;
  }) => {
    setOpen(false);
    router.push(buildHref(next));
  };

  const hasFilters =
    Boolean(search.trim()) ||
    sort !== "default" ||
    category !== "all" ||
    wordType !== "all" ||
    status !== "all";

  const activeCount =
    (sort !== "default" ? 1 : 0) +
    (category !== "all" ? 1 : 0) +
    (wordType !== "all" ? 1 : 0) +
    (status !== "all" ? 1 : 0);

  const pendingActiveCount =
    (pending.sort !== "default" ? 1 : 0) +
    (pending.category !== "all" ? 1 : 0) +
    (pending.wordType !== "all" ? 1 : 0) +
    (pending.status !== "all" ? 1 : 0);

  const categoryChoices = [
    { value: "all", label: "All Categories", labelBn: "সব বিভাগ" },
    ...categories.map((c) => ({
      value: c,
      label: formatCategoryLabel(c),
      labelBn: formatCategoryLabel(c),
    })),
  ];

  return (
    <div className="mb-4 mt-1">
      {/* Search Bar, Filter Button & View Toggle (Strictly in One Line) */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 w-full flex-nowrap">
        {/* iOS Search Bar */}
        <form
          className="relative flex-1 min-w-0 flex items-center min-h-[42px] sm:min-h-[44px] rounded-[14px] bg-[rgba(120,120,128,0.12)] dark:bg-[rgba(120,120,128,0.24)] px-3 text-[#6E6E73] dark:text-[#A1A1A6] transition-all"
          onSubmit={(e) => {
            e.preventDefault();
            push({ q: searchQuery !== undefined ? searchQuery : searchTerm });
          }}
        >
          <Search
            className="size-4 sm:size-[19px] shrink-0 text-[#8E8E93] mr-2 pointer-events-none"
            aria-hidden
          />
          <input
            ref={searchInputRef}
            type="text"
            name="q"
            value={searchQuery !== undefined ? searchQuery : searchTerm}
            onFocus={() => onSearchActiveChange?.(true)}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              onSearchQueryChange?.(e.target.value);
            }}
            placeholder={t("খুঁজুন…", "Search…")}
            aria-label={t("এই লেভেলে খুঁজুন", "Search this level")}
            className="w-full min-w-0 bg-transparent text-[14px] sm:text-[15.5px] text-[#1C1C1E] dark:text-[#F5F5F7] placeholder-[#8E8E93] outline-none"
          />
          {(searchQuery || searchTerm) && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setSearchTerm("");
                onSearchQueryChange?.("");
                searchInputRef.current?.focus();
              }}
              className="flex size-5 shrink-0 items-center justify-center rounded-full bg-[rgba(120,120,128,0.3)] text-[#1C1C1E] dark:text-white text-xs ml-1 cursor-pointer transition-opacity hover:opacity-80"
              aria-label={t("সার্চ মুছুন", "Clear search")}
            >
              ✕
            </button>
          )}
        </form>

        {/* Filter and View Toggle Controls (Animate out when Search is active) */}
        <AnimatePresence initial={false}>
          {!isSearchActive && (
            <motion.div
              key="controls-bar"
              initial={{ opacity: 0, scale: 0.95, width: 0 }}
              animate={{ opacity: 1, scale: 1, width: "auto" }}
              exit={{ opacity: 0, scale: 0.95, width: 0 }}
              transition={{ duration: 0.2 }}
              className="flex items-center gap-1.5 sm:gap-2.5 shrink-0 overflow-hidden"
            >
              {/* Filter Button */}
              <button
                type="button"
                onClick={() => {
                  setPending({ sort, category, wordType, status });
                  setOpen(true);
                }}
                className={cn(
                  "flex min-h-[42px] sm:min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 rounded-[14px] px-2.5 sm:px-3.5 text-[13px] sm:text-[13.5px] font-semibold transition-all active:scale-95",
                  activeCount > 0
                    ? "bg-[#1C1C1E] text-white dark:bg-white dark:text-[#1C1C1E] shadow-xs"
                    : "bg-[rgba(120,120,128,0.12)] text-[#1C1C1E] hover:bg-[rgba(120,120,128,0.18)] dark:bg-[rgba(120,120,128,0.24)] dark:text-[#F5F5F7] dark:hover:bg-[rgba(120,120,128,0.3)]"
                )}
              >
                <SlidersHorizontal className="size-4 shrink-0" />
                <span className="hidden sm:inline">{t("ফিল্টার", "Filter")}</span>
                {activeCount > 0 && (
                  <span
                    className={cn(
                      "flex size-4.5 sm:size-5 items-center justify-center rounded-full text-[10px] sm:text-[11px] font-bold",
                      activeCount > 0
                        ? "bg-white text-[#1C1C1E] dark:bg-[#1C1C1E] dark:text-[#F5F5F7]"
                        : "bg-[#1C1C1E] text-white"
                    )}
                  >
                    {activeCount}
                  </span>
                )}
              </button>

              {/* Single View Toggle Button */}
              {onViewModeChange && (
                <button
                  type="button"
                  onClick={() =>
                    onViewModeChange(viewMode === "compact" ? "cards" : "compact")
                  }
                  aria-label={
                    viewMode === "compact"
                      ? t("কার্ড ভিউতে পরিবর্তন করুন", "Switch to Card view")
                      : t("কমপ্যাক্ট ভিউতে পরিবর্তন করুন", "Switch to Compact view")
                  }
                  title={
                    viewMode === "compact"
                      ? t("কার্ড ভিউ", "Card view")
                      : t("কমপ্যাক্ট ভিউ", "Compact view")
                  }
                  className={cn(
                    "flex min-h-[42px] sm:min-h-[44px] size-[42px] sm:size-[44px] shrink-0 cursor-pointer items-center justify-center rounded-[14px] transition-all active:scale-95",
                    "bg-[rgba(120,120,128,0.12)] text-[#1C1C1E] hover:bg-[rgba(120,120,128,0.18)] dark:bg-[rgba(120,120,128,0.24)] dark:text-[#F5F5F7] dark:hover:bg-[rgba(120,120,128,0.3)]"
                  )}
                >
                  {viewMode === "compact" ? (
                    <LayoutGrid className="size-4.5 text-[#1C1C1E] dark:text-[#F5F5F7]" />
                  ) : (
                    <LayoutList className="size-4.5 text-[#1C1C1E] dark:text-[#F5F5F7]" />
                  )}
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* iOS Cancel Button (Animates in when Search is active) */}
        <AnimatePresence initial={false}>
          {isSearchActive && (
            <motion.button
              key="cancel-search-btn"
              initial={{ opacity: 0, x: 8, width: 0 }}
              animate={{ opacity: 1, x: 0, width: "auto" }}
              exit={{ opacity: 0, x: 8, width: 0 }}
              transition={{ duration: 0.2 }}
              type="button"
              onClick={() => {
                setSearchTerm("");
                onSearchQueryChange?.("");
                onSearchActiveChange?.(false);
                if (search) {
                  push({ q: "" });
                }
              }}
              className="text-[14.5px] sm:text-[15.5px] font-medium text-[#F26419] dark:text-[#FF7A33] px-1 sm:px-2 active:opacity-60 transition-opacity whitespace-nowrap cursor-pointer shrink-0 overflow-hidden"
            >
              {t("বাতিল", "Cancel")}
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      {/* Active Filter Quick-Dismiss Chips */}
      {!isSearchActive && hasFilters && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 px-0.5">
          <span className="text-[11.5px] font-medium text-[#6E6E73] dark:text-[#A1A1A6] mr-1">
            {t("ফিল্টার:", "Filters:")}
          </span>

          {search.trim() && (
            <button
              type="button"
              onClick={() => {
                setSearchTerm("");
                push({ q: "" });
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-[rgba(120,120,128,0.12)] dark:bg-[rgba(120,120,128,0.24)] px-3 py-1 text-[12px] font-medium text-[#1C1C1E] dark:text-[#F5F5F7] hover:bg-rose-500/10 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400 transition-colors"
            >
              <span>&ldquo;{search}&rdquo;</span>
              <X className="size-3 opacity-60" />
            </button>
          )}

          {status !== "all" && (
            <button
              type="button"
              onClick={() => push({ status: "all" })}
              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/12 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 px-3 py-1 text-[12px] font-semibold hover:bg-rose-500/10 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400 transition-colors"
            >
              <span>
                {STATUS_OPTIONS.find((s) => s.value === status)
                  ? t(
                      STATUS_OPTIONS.find((s) => s.value === status)!.labelBn,
                      STATUS_OPTIONS.find((s) => s.value === status)!.label,
                    )
                  : status}
              </span>
              <X className="size-3 opacity-60" />
            </button>
          )}

          {wordType !== "all" && (
            <button
              type="button"
              onClick={() => push({ wordType: "all" })}
              className="inline-flex items-center gap-1.5 rounded-full bg-[rgba(120,120,128,0.12)] dark:bg-[rgba(120,120,128,0.24)] px-3 py-1 text-[12px] font-medium text-[#1C1C1E] dark:text-[#F5F5F7] hover:bg-rose-500/10 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400 transition-colors"
            >
              <span>
                {POS_OPTIONS.find((p) => p.value === wordType)
                  ? t(
                      POS_OPTIONS.find((p) => p.value === wordType)!.labelBn,
                      POS_OPTIONS.find((p) => p.value === wordType)!.label,
                    )
                  : wordType}
              </span>
              <X className="size-3 opacity-60" />
            </button>
          )}

          {category !== "all" && (
            <button
              type="button"
              onClick={() => push({ category: "all" })}
              className="inline-flex items-center gap-1.5 rounded-full bg-[rgba(120,120,128,0.12)] dark:bg-[rgba(120,120,128,0.24)] px-3 py-1 text-[12px] font-medium text-[#1C1C1E] dark:text-[#F5F5F7] hover:bg-rose-500/10 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400 transition-colors"
            >
              <span>{formatCategoryLabel(category)}</span>
              <X className="size-3 opacity-60" />
            </button>
          )}

          {sort !== "default" && (
            <button
              type="button"
              onClick={() => push({ sort: "default" })}
              className="inline-flex items-center gap-1.5 rounded-full bg-[rgba(120,120,128,0.12)] dark:bg-[rgba(120,120,128,0.24)] px-3 py-1 text-[12px] font-medium text-[#1C1C1E] dark:text-[#F5F5F7] hover:bg-rose-500/10 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400 transition-colors"
            >
              <span>{sort === "az" ? "A → Z" : "Z → A"}</span>
              <X className="size-3 opacity-60" />
            </button>
          )}
        </div>
      )}

      {/* Redesigned Clean Modal Filter Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          showCloseButton={false}
          className="max-w-md sm:max-w-lg rounded-[28px] sm:rounded-[32px] bg-white p-5 sm:p-6 shadow-2xl dark:bg-[#1c1c1e] border border-black/[0.06] dark:border-white/[0.08] max-h-[88vh] overflow-y-auto"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-3.5 border-b border-black/[0.05] dark:border-white/[0.06]">
            <div>
              <DialogTitle className="text-lg font-bold tracking-tight text-[#242423] dark:text-[#f3f3f2]">
                {t("ফিল্টার ও বাছাই", "Filter Words")}
              </DialogTitle>
              <DialogDescription className="mt-0.5 text-xs text-[#242423]/55 dark:text-zinc-400">
                {t(
                  "শেখার স্ট্যাটাস, পদের ধরন ও বিষয় নির্বাচন করুন।",
                  "Refine words by study status, part of speech, and topic."
                )}
              </DialogDescription>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="flex size-8 items-center justify-center rounded-full bg-[#f1f1ef] text-[#242423]/70 hover:bg-[#eaeae8] hover:text-[#242423] dark:bg-[#252528] dark:text-zinc-300 dark:hover:bg-[#2c2c30]"
            >
              <X className="size-4" />
            </button>
          </div>

          <div className="space-y-5 pt-3">
            {/* 1. Study Status Filter */}
            <div>
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#242423]/50 dark:text-zinc-400 mb-2">
                <Bookmark className="size-3.5" />
                <span>{t("শেখার স্ট্যাটাস (Study Status)", "Study Status")}</span>
              </p>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {STATUS_OPTIONS.map((st) => {
                  const Icon = st.icon;
                  const isActive = pending.status === st.value;
                  return (
                    <button
                      key={st.value}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setPending((p) => ({ ...p, status: st.value }))}
                      className={cn(
                        "flex items-center justify-center gap-1.5 rounded-full py-2 px-2.5 text-xs font-semibold transition-all active:scale-95",
                        isActive
                          ? "bg-[#242423] text-white shadow-xs dark:bg-white dark:text-[#242423]"
                          : "bg-[#f1f1ef] text-[#242423]/70 hover:bg-[#eaeae8] hover:text-[#242423] dark:bg-[#252528] dark:text-zinc-300 dark:hover:bg-[#2c2c30]"
                      )}
                    >
                      <Icon className="size-3.5 shrink-0" />
                      <span>{t(st.labelBn, st.label)}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Parts of Speech */}
            <div>
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#242423]/50 dark:text-zinc-400 mb-2">
                <Tags className="size-3.5" />
                <span>{t("পদের ধরন (Part of Speech)", "Parts of Speech")}</span>
              </p>
              <div className="flex flex-wrap gap-1.5">
                {POS_OPTIONS.map((pos) => {
                  const isActive = pending.wordType === pos.value;
                  return (
                    <button
                      key={pos.value}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setPending((p) => ({ ...p, wordType: pos.value }))}
                      className={cn(
                        "rounded-full px-3 py-1.5 text-xs font-semibold transition-all active:scale-95",
                        isActive
                          ? "bg-[#242423] text-white shadow-xs dark:bg-white dark:text-[#242423]"
                          : "bg-[#f1f1ef] text-[#242423]/70 hover:bg-[#eaeae8] hover:text-[#242423] dark:bg-[#252528] dark:text-zinc-300 dark:hover:bg-[#2c2c30]"
                      )}
                    >
                      {t(pos.labelBn, pos.label)}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Category / Topics */}
            <div>
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#242423]/50 dark:text-zinc-400 mb-2">
                <Layers className="size-3.5" />
                <span>{t("বিষয় বা ক্যাটাগরি", "Category / Topic")}</span>
              </p>
              <div className="flex flex-wrap gap-1.5 max-h-44 overflow-y-auto pr-1">
                {categoryChoices.map((c) => {
                  const isActive = pending.category === c.value;
                  return (
                    <button
                      key={c.value}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setPending((p) => ({ ...p, category: c.value }))}
                      className={cn(
                        "rounded-full px-3 py-1.5 text-xs font-semibold transition-all active:scale-95 flex items-center gap-1.5",
                        isActive
                          ? "bg-[#242423] text-white shadow-xs dark:bg-white dark:text-[#242423]"
                          : "bg-[#f1f1ef] text-[#242423]/70 hover:bg-[#eaeae8] hover:text-[#242423] dark:bg-[#252528] dark:text-zinc-300 dark:hover:bg-[#2c2c30]"
                      )}
                    >
                      <span>{t(c.labelBn, c.label)}</span>
                      {isActive && <Check className="size-3" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4. Sort Order */}
            <div>
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#242423]/50 dark:text-zinc-400 mb-2">
                <ArrowUpDown className="size-3.5" />
                <span>{t("সাজানোর ক্রম", "Sort Order")}</span>
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {SORT_OPTIONS.map((s) => {
                  const isActive = pending.sort === s.value;
                  return (
                    <button
                      key={s.value}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setPending((p) => ({ ...p, sort: s.value }))}
                      className={cn(
                        "rounded-full p-2 text-center text-xs font-semibold transition-all active:scale-95",
                        isActive
                          ? "bg-[#242423] text-white shadow-xs dark:bg-white dark:text-[#242423]"
                          : "bg-[#f1f1ef] text-[#242423]/70 hover:bg-[#eaeae8] hover:text-[#242423] dark:bg-[#252528] dark:text-zinc-300 dark:hover:bg-[#2c2c30]"
                      )}
                    >
                      {t(s.labelBn, s.label)}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center gap-2.5 pt-3 border-t border-black/[0.05] dark:border-white/[0.06]">
              <button
                type="button"
                onClick={() => {
                  setPending({
                    sort: "default",
                    category: "all",
                    wordType: "all",
                    status: "all",
                  });
                }}
                className="flex h-11 items-center justify-center gap-1.5 rounded-full border border-black/[0.08] px-5 text-xs font-semibold text-[#242423]/70 hover:bg-[#f1f1ef] hover:text-[#242423] active:scale-95 dark:border-white/[0.1] dark:text-zinc-300 dark:hover:bg-[#252528] dark:hover:text-white"
              >
                <RotateCcw className="size-3.5" />
                <span>{t("রিসেট", "Reset")}</span>
              </button>

              <button
                type="button"
                onClick={() => push(pending)}
                className="flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-[#242423] px-6 text-xs font-bold text-white shadow-xs hover:bg-black active:scale-95 dark:bg-white dark:text-[#242423] dark:hover:bg-zinc-200 transition-all"
              >
                <span>
                  {t(
                    `প্রয়োগ করুন ${pendingActiveCount > 0 ? `(${pendingActiveCount})` : ""}`,
                    `Apply Filters ${pendingActiveCount > 0 ? `(${pendingActiveCount})` : ""}`
                  )}
                </span>
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
