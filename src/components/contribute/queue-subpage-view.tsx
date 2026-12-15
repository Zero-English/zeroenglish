"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useT } from "@/components/language-provider";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  useContributeQueueStore,
  type QueueDraftItem,
} from "./contribute-queue-store";

const CARD =
  "rounded-[20px] border border-border/60 bg-card shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden";

function kindLabel(kind: QueueDraftItem["kind"]): string {
  if (kind === "quiz") return "Quiz";
  if (kind === "vocabulary") return "Vocabulary";
  return "Conversation";
}

export function QueueSubPageView() {
  const t = useT();
  const router = useRouter();
  const items = useContributeQueueStore((s) => s.items);
  const removeItem = useContributeQueueStore((s) => s.removeItem);
  const clearAll = useContributeQueueStore((s) => s.clearAll);
  const setEditingItem = useContributeQueueStore((s) => s.setEditingItem);

  const [previewItem, setPreviewItem] = useState<QueueDraftItem | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function handleEdit(item: QueueDraftItem) {
    setEditingItem(item);
    router.push(`/contribute/${item.kind}`);
  }

  async function handleSubmitAll() {
    if (!items.length) return;
    setSubmitting(true);

    try {
      const quizItems = items.filter((i) => i.kind === "quiz");
      const vocabItems = items.filter((i) => i.kind === "vocabulary");
      const convItems = items.filter((i) => i.kind === "conversation");

      if (quizItems.length > 0) {
        const rows = quizItems.map((q) => ({
          quizType: q.data.quizType.trim(),
          questionText: q.data.questionText.trim(),
          options: q.data.options.map((o) => o.trim()).filter(Boolean),
          difficultyLevel: q.data.difficultyLevel,
          answer: q.data.answer.trim(),
          explanation: q.data.explanation.trim(),
          class: q.data.class,
        }));
        const file = new File([JSON.stringify(rows)], "questions.json", {
          type: "application/json",
        });
        const formData = new FormData();
        formData.append("file", file);
        const res = await fetch("/api/v1/quiz?bulk=true", {
          method: "POST",
          body: formData,
        });
        const json = await res.json();
        if (!res.ok || !json.success) {
          throw new Error(json.message || "Failed to submit quiz questions.");
        }
      }

      if (vocabItems.length > 0) {
        const rows = vocabItems.map((w) => ({
          word: w.data.word.trim(),
          meaningBn: w.data.meaningBn.map((m) => m.trim()).filter(Boolean),
          synonyms: w.data.synonyms.map((s) => s.trim()).filter(Boolean),
          antonyms: w.data.antonyms.map((a) => a.trim()).filter(Boolean),
          definitionEn: w.data.definitionEn.trim(),
          definitionBn: w.data.definitionBn.trim(),
          examplesEn: w.data.examplesEn.map((e) => e.trim()).filter(Boolean),
          examplesBn: w.data.examplesBn.map((e) => e.trim()).filter(Boolean),
          level: w.data.level,
          category: w.data.category.trim() || "Oxford5000",
          wordType: w.data.wordType.map((wt) => wt.trim()).filter(Boolean),
        }));
        const file = new File([JSON.stringify(rows)], "words.json", {
          type: "application/json",
        });
        const formData = new FormData();
        formData.append("file", file);
        const res = await fetch("/api/v1/words?bulk=true", {
          method: "POST",
          body: formData,
        });
        const json = await res.json();
        if (!res.ok || !json.success) {
          throw new Error(json.message || "Failed to submit vocabulary.");
        }
      }

      if (convItems.length > 0) {
        const payload = convItems.map((c) => ({
          category: c.data.category,
          slug: c.data.slug,
          english: c.data.english,
          bangla: c.data.bangla,
          pronunciation: c.data.pronunciation,
          replies: c.data.replies,
          level: c.data.level,
          tone: c.data.tone,
          tags: c.data.tags,
          usageNote: c.data.usageNote,
          avoidNote: c.data.avoidNote,
          isCommon: c.data.isCommon,
        }));
        const res = await fetch("/api/v1/conversations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ conversations: payload }),
        });
        const json = await res.json();
        if (!res.ok || !json.success) {
          throw new Error(json.message || "Failed to submit conversations.");
        }
      }

      const count = items.length;
      clearAll();
      toast.success(
        t(
          `${count}টি আইটেম পর্যালোচনার জন্য জমা দেওয়া হয়েছে (অপেক্ষমাণ)।`,
          `${count} item(s) submitted — now Pending review.`
        )
      );
      router.push("/contribute/submissions");
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : t("জমা দিতে ব্যর্থ হয়েছে।", "Failed to submit items.")
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <div className="text-[12.5px] font-semibold uppercase tracking-[0.05em] text-muted-foreground mx-4 mt-2 mb-2 flex items-baseline justify-between">
        <span>{t("ড্রাফটসমূহ", "Drafts")}</span>
        <span className="normal-case font-medium">
          {items.length} {items.length === 1 ? "draft" : "drafts"}
        </span>
      </div>

      {items.length === 0 ? (
        <div className={CARD}>
          <div className="py-10 px-5 text-center text-sm text-muted-foreground leading-relaxed">
            {t(
              "কিউ খালি আছে। কোনো সেকশনের ফর্ম পূরণ করে “কিউতে যোগ করুন” চাপুন।",
              "Queue is empty. Fill in any section form and click “Add to Queue”."
            )}
          </div>
        </div>
      ) : (
        <div className={CARD}>
          <div className="divide-y divide-border/50 px-4">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex items-start justify-between gap-3 py-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-[15.5px] font-semibold text-foreground truncate">
                    {item.title}
                  </p>
                  <p className="text-[13px] text-muted-foreground truncate mt-0.5">
                    {kindLabel(item.kind)}
                    {item.subtitle ? ` · ${item.subtitle}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setPreviewItem(item)}
                    className="text-[13px] font-semibold text-primary px-1.5 py-1 cursor-pointer"
                  >
                    {t("প্রিভিউ", "Preview")}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleEdit(item)}
                    className="text-[13px] font-semibold text-primary px-1.5 py-1 cursor-pointer"
                  >
                    {t("এডিট", "Edit")}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      removeItem(item.id);
                      toast(t("কিউ থেকে সরানো হয়েছে", "Removed from queue"));
                    }}
                    className="text-[13px] font-semibold text-destructive px-1.5 py-1 cursor-pointer"
                  >
                    {t("ডিলিট", "Delete")}
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="p-4 border-t border-border/50">
            <Button
              type="button"
              disabled={submitting}
              onClick={handleSubmitAll}
              className="w-full h-12 rounded-full text-[15.5px] font-semibold cursor-pointer"
            >
              {submitting
                ? t("জমা দেওয়া হচ্ছে…", "Submitting…")
                : t(
                    `সব জমা দিন (${items.length})`,
                    `Submit All (${items.length})`
                  )}
            </Button>
          </div>
        </div>
      )}

      <Dialog
        open={!!previewItem}
        onOpenChange={(open) => !open && setPreviewItem(null)}
      >
        <DialogContent className="sm:max-w-[540px] max-h-[85dvh] overflow-y-auto">
          {previewItem ? (
            <>
              <DialogHeader>
                <DialogTitle>{previewItem.title}</DialogTitle>
                <DialogDescription>
                  {t(
                    "প্রিভিউ — যেভাবে লার্নাররা দেখবে তার কাছাকাছি রূপ।",
                    "Preview — close to how learners will see it."
                  )}
                </DialogDescription>
              </DialogHeader>
              <div className="rounded-2xl border border-border/60 divide-y divide-border/50 overflow-hidden">
                {Object.entries(previewItem.data)
                  .filter(([k, v]) => {
                    if (k === "id") return false;
                    if (v === "" || v == null) return false;
                    if (Array.isArray(v) && v.length === 0) return false;
                    return true;
                  })
                  .map(([k, v]) => (
                    <div key={k} className="px-4 py-2.5">
                      <span className="block text-xs text-muted-foreground mb-0.5">
                        {k}
                      </span>
                      <div className="text-sm text-foreground break-words">
                        {Array.isArray(v)
                          ? v.join(" · ")
                          : typeof v === "boolean"
                            ? v
                              ? "Yes"
                              : "No"
                            : String(v)}
                      </div>
                    </div>
                  ))}
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
