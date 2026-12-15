"use client";

import { useEffect, useState } from "react";
import { ChevronRight } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useT } from "@/components/language-provider";
import { cn } from "@/lib/utils";
import { quizTypeI18n, difficultyI18n, levelI18n } from "./types";
import { SubmissionDialog } from "./submission-dialog";

const CARD =
  "rounded-[20px] border border-border/60 bg-card shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden";
const SECTION_H =
  "text-[12.5px] font-semibold uppercase tracking-[0.05em] text-muted-foreground mx-4 mt-5 mb-2 flex items-baseline justify-between gap-2";

const ITEMS_PER_PAGE = 10;

export type MyItem =
  | {
      kind: "question";
      id: number;
      quizType: string;
      questionText: string;
      difficultyLevel: string;
      isPending: boolean;
      options: string[];
      answer: string;
      explanation: string;
      class: string[];
    }
  | {
      kind: "word";
      id: number;
      word: string;
      meaningBn: string[];
      level: string;
      category: string;
      isPending: boolean;
      synonyms: string[];
      antonyms: string[];
      definitionEn: string;
      definitionBn: string;
      examplesEn: string[];
      examplesBn: string[];
      wordType: string[];
    };

type SubmissionData = {
  items: MyItem[];
  total: number;
  totalPages: number;
  page: number;
};

type SubmissionType = "question" | "word";

export function MySubmissions() {
  const [type, setType] = useState<SubmissionType>("word");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<SubmissionData | null>(null);
  const [selected, setSelected] = useState<MyItem | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const t = useT();

  useEffect(() => {
    let cancelled = false;
    const endpoint =
      type === "question" ? "/api/v1/quiz/mine" : "/api/v1/words/mine";

    fetch(`${endpoint}?page=${page}&limit=${ITEMS_PER_PAGE}`)
      .then((res) => res.json())
      .then((json) => {
        if (cancelled) return;
        if (json.success && Array.isArray(json.data)) {
          const items: MyItem[] =
            type === "question"
              ? (
                  json.data as Array<{
                    id: number;
                    quizType: string;
                    questionText: string;
                    difficultyLevel: string;
                    isPending: boolean;
                    options: string[];
                    answer: string;
                    explanation: string;
                    class: string[];
                  }>
                ).map((q) => ({ kind: "question", ...q }))
              : (
                  json.data as Array<{
                    id: number;
                    word: string;
                    meaningBn: string[];
                    level: string;
                    category: string;
                    isPending: boolean;
                    synonyms: string[];
                    antonyms: string[];
                    definitionEn: string;
                    definitionBn: string;
                    examplesEn: string[];
                    examplesBn: string[];
                    wordType: string[];
                  }>
                ).map((w) => ({ kind: "word", ...w }));
          setData({
            items,
            total: json.pagination?.total ?? json.data.length,
            totalPages: json.pagination?.totalPages ?? 1,
            page,
          });
        } else {
          setData({ items: [], total: 0, totalPages: 1, page });
        }
      })
      .catch(() => {
        if (!cancelled) setData({ items: [], total: 0, totalPages: 1, page });
      });

    return () => {
      cancelled = true;
    };
  }, [type, page]);

  const loading = data === null || data.page !== page;
  const items = data?.items ?? [];
  const totalPages = data?.totalPages ?? 1;
  const total = data?.total ?? 0;

  const pendingCount = items.filter((i) => i.isPending).length;
  const approvedCount = items.filter((i) => !i.isPending).length;

  function openItem(item: MyItem) {
    setSelected(item);
    setDialogOpen(true);
  }

  function handleSaved(updated: MyItem) {
    setData((prev) =>
      prev
        ? {
            ...prev,
            items: prev.items.map((it) =>
              it.id === updated.id ? { ...updated, isPending: true } : it
            ),
          }
        : prev
    );
  }

  function handleDeleted(id: number) {
    setData((prev) =>
      prev
        ? {
            ...prev,
            items: prev.items.filter((it) => it.id !== id),
            total: Math.max(0, prev.total - 1),
          }
        : prev
    );
  }

  return (
    <div>
      {/* Small Segmented Control: Words / Questions */}
      <div className="grid grid-cols-2 gap-0.5 rounded-[11px] bg-muted p-0.5 border border-border/50 mb-4">
        {(
          [
            { key: "word", labelBn: "শব্দভাণ্ডার", labelEn: "Words" },
            { key: "question", labelBn: "কুইজ প্রশ্ন", labelEn: "Questions" },
          ] as { key: SubmissionType; labelBn: string; labelEn: string }[]
        ).map((tab) => {
          const active = type === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setType(tab.key);
                setPage(1);
              }}
              className={cn(
                "min-h-[34px] rounded-[9px] text-[13.5px] font-medium transition-all cursor-pointer",
                active
                  ? "bg-card text-foreground font-semibold shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {t(tab.labelBn, tab.labelEn)}
            </button>
          );
        })}
      </div>

      {/* Summary Grouped Card */}
      <div className={cn(SECTION_H, "mt-1")}>{t("সারসংক্ষেপ", "Summary")}</div>
      <div className={cn(CARD, "divide-y divide-border/50")}>
        <div className="px-4 py-2.5">
          <small className="block text-[12.5px] text-muted-foreground">
            {t("মোট", "Total")}
          </small>
          <div className="text-[15.5px]">
            <b>{total}</b> {t("টি সাবমিশন", "submissions")}
          </div>
        </div>
        <div className="px-4 py-2.5">
          <small className="block text-[12.5px] text-muted-foreground">
            {t("পর্যালোচনাধীন", "Pending Review")}
          </small>
          <div className="text-[15.5px]">
            <b>{pendingCount}</b> {t("অপেক্ষমাণ", "pending")}
          </div>
        </div>
        <div className="px-4 py-2.5">
          <small className="block text-[12.5px] text-muted-foreground">
            {t("অনুমোদিত ও লাইভ", "Approved & Live")}
          </small>
          <div className="text-[15.5px]">
            <b>{approvedCount}</b> {t("লাইভ", "live")}
          </div>
        </div>
      </div>

      {/* Items List */}
      <div className={SECTION_H}>
        <span>
          {type === "word"
            ? t("শব্দভাণ্ডার", "Words")
            : t("কুইজ প্রশ্ন", "Questions")}
        </span>
        <span className="normal-case font-medium">{total}</span>
      </div>

      <div className={cn(CARD, "divide-y divide-border/50")}>
        {loading ? (
          <div className="p-4 space-y-2.5">
            <Skeleton className="h-12 rounded-xl" />
            <Skeleton className="h-12 rounded-xl" />
            <Skeleton className="h-12 rounded-xl" />
          </div>
        ) : items.length === 0 ? (
          <div className="py-8 px-4 text-center text-sm text-muted-foreground">
            {t("এখানে এখনো কোনো সাবমিশন নেই।", "No submissions here yet.")}
          </div>
        ) : (
          items.map((item) => {
            const title =
              item.kind === "question" ? item.questionText : item.word;
            const subtitle =
              item.kind === "question"
                ? `${t(...quizTypeI18n(item.quizType))} · ${t(...difficultyI18n(item.difficultyLevel))}`
                : `${item.meaningBn.slice(0, 2).join(", ")} · ${t(...levelI18n(item.level))}`;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => openItem(item)}
                className="flex items-center gap-3 px-4 py-3 min-h-[56px] w-full text-left hover:bg-muted/50 active:bg-muted transition-colors cursor-pointer"
              >
                <span className="flex-1 min-w-0">
                  <b className="block text-[15.5px] font-semibold leading-snug text-foreground truncate">
                    {title}
                  </b>
                  <span className="block text-[13px] text-muted-foreground mt-0.5 truncate">
                    {subtitle}
                  </span>
                </span>
                {item.isPending ? (
                  <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[12px] font-semibold text-amber-700 dark:text-amber-300 whitespace-nowrap shrink-0">
                    {t("অপেক্ষমাণ / Pending", "Pending")}
                  </span>
                ) : (
                  <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[12px] font-semibold text-emerald-700 dark:text-emerald-300 whitespace-nowrap shrink-0">
                    {t("অনুমোদিত / Approved", "Approved")}
                  </span>
                )}
                <ChevronRight className="size-4 text-muted-foreground/60 shrink-0" />
              </button>
            );
          })
        )}
      </div>

      {/* Prev / Next Pager */}
      {totalPages > 1 ? (
        <div className="flex items-center justify-between px-1 mt-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="text-sm font-semibold text-primary px-2 py-2.5 disabled:text-muted-foreground/40 cursor-pointer"
          >
            {t("‹ পূর্ববর্তী", "‹ Prev")}
          </button>
          <span className="text-[13.5px] text-muted-foreground">
            {t(`পৃষ্ঠা ${page} / ${totalPages}`, `Page ${page} of ${totalPages}`)}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="text-sm font-semibold text-primary px-2 py-2.5 disabled:text-muted-foreground/40 cursor-pointer"
          >
            {t("পরবর্তী ›", "Next ›")}
          </button>
        </div>
      ) : null}

      <SubmissionDialog
        item={selected}
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) setSelected(null);
        }}
        onSaved={handleSaved}
        onDeleted={handleDeleted}
      />
    </div>
  );
}
