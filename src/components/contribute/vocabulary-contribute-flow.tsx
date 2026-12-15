"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { BookOpen, ChevronRight, FileJson, Upload } from "lucide-react";
import { toast } from "sonner";
import { useT } from "@/components/language-provider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { wordsArraySchema } from "@/utils/validation/zod";
import {
  WordEditor,
  emptyWordDraft,
  validateWordDraft,
  WORD_DRAFT_ERROR_I18N,
} from "./word-editor";
import { type DraftWord } from "./types";
import { ModeSwitch, type ManualMode } from "./shared";
import { useContributeQueueStore } from "./contribute-queue-store";

const CARD =
  "rounded-[20px] border border-border/60 bg-card shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden";

function wordKey(word: string): string {
  return word.trim().toLowerCase();
}

export function VocabularyContributeFlow() {
  const [manualDraft, setManualDraft] = useState<DraftWord>(() =>
    emptyWordDraft()
  );
  const [manualError, setManualError] = useState<string | null>(null);
  const [mode, setMode] = useState<ManualMode>("manual");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const t = useT();

  const queueItems = useContributeQueueStore((s) => s.items);
  const editingItem = useContributeQueueStore((s) => s.editingItem);
  const addItem = useContributeQueueStore((s) => s.addItem);
  const updateItem = useContributeQueueStore((s) => s.updateItem);
  const setEditingItem = useContributeQueueStore((s) => s.setEditingItem);

  useEffect(() => {
    if (editingItem && editingItem.kind === "vocabulary") {
      setManualDraft(editingItem.data);
      setEditingId(editingItem.id);
      setMode("manual");
      setManualError(null);
      setEditingItem(null);
    }
  }, [editingItem, setEditingItem]);

  function handleAddManual() {
    const error = validateWordDraft(manualDraft);
    if (error) {
      setManualError(t(...WORD_DRAFT_ERROR_I18N[error]));
      return;
    }

    const key = wordKey(manualDraft.word);
    const duplicate = queueItems.some(
      (q) =>
        q.kind === "vocabulary" &&
        q.id !== editingId &&
        wordKey(q.data.word) === key
    );
    if (duplicate) {
      setManualError(
        t(
          "এই শব্দটি আপনার কিউতে ইতিমধ্যেই আছে।",
          "This word is already in your review queue."
        )
      );
      return;
    }

    const id =
      editingId ?? `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const subtitle = `${manualDraft.meaningBn.find((m) => m.trim()) ?? ""} · ${manualDraft.level}`;

    if (editingId) {
      updateItem(editingId, {
        id,
        kind: "vocabulary",
        title: manualDraft.word.trim(),
        subtitle,
        data: { ...manualDraft, id },
      });
      setEditingId(null);
      toast(t("ড্রাফট আপডেট হয়েছে", "Draft updated in queue"));
    } else {
      addItem({
        id,
        kind: "vocabulary",
        title: manualDraft.word.trim(),
        subtitle,
        data: { ...manualDraft, id },
      });
      toast(t("কিউতে যোগ করা হয়েছে", "Added to draft queue"));
    }

    setManualDraft(emptyWordDraft());
    setManualError(null);
  }

  async function handleBulkFile(file: File) {
    setImporting(true);
    try {
      if (!file.name.toLowerCase().endsWith(".json")) {
        toast.error(
          t("শুধুমাত্র .json ফাইল অনুমোদিত।", "Only .json files are allowed.")
        );
        return;
      }
      const text = await file.text();
      let body: unknown;
      try {
        body = JSON.parse(text);
      } catch {
        toast.error(
          t(
            "JSON সঠিক নয়। ফাইলের সিনট্যাক্স পরীক্ষা করুন।",
            "Invalid JSON. Please check the file syntax."
          )
        );
        return;
      }

      const arr = Array.isArray(body)
        ? body
        : body && typeof body === "object" && "words" in body
          ? (body as { words: unknown }).words
          : body;

      const parsed = wordsArraySchema.safeParse(arr);
      if (!parsed.success) {
        const issue = parsed.error.issues[0];
        const location = issue?.path?.join(".");
        const detail = issue?.message ?? "Invalid data";
        toast.error(
          t(
            `"${location ?? "row"}"-এ যাচাই ব্যর্থ: ${detail}`,
            `Validation failed at "${location ?? "row"}": ${detail}`
          )
        );
        return;
      }

      const existingKeys = new Set(
        queueItems
          .filter((q) => q.kind === "vocabulary")
          .map((q) => wordKey(q.data.word))
      );

      let added = 0;
      for (const row of parsed.data) {
        const key = wordKey(row.word);
        if (existingKeys.has(key)) continue;
        existingKeys.add(key);

        const draft = emptyWordDraft({
          word: row.word,
          meaningBn: [...row.meaningBn],
          synonyms: [...row.synonyms],
          antonyms: [...row.antonyms],
          definitionEn: row.definitionEn,
          definitionBn: row.definitionBn,
          examplesEn: [...row.examplesEn],
          examplesBn: [...row.examplesBn],
          level: row.level,
          category: row.category,
          wordType: [...row.wordType],
        });
        const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        addItem({
          id,
          kind: "vocabulary",
          title: draft.word,
          subtitle: `${draft.meaningBn[0] ?? ""} · ${draft.level} · Bulk`,
          data: { ...draft, id },
        });
        added++;
      }

      if (added === 0) {
        toast(
          t("সবগুলো শব্দ ইতিমধ্যেই কিউতে আছে।", "All words were already in the queue.")
        );
      } else {
        toast.success(
          t(
            `${added}টি শব্দ কিউতে যোগ হয়েছে।`,
            `${added} word(s) added to queue.`
          )
        );
      }
    } finally {
      setImporting(false);
    }
  }

  function downloadSample() {
    const sample = [
      {
        word: "brilliant",
        meaningBn: ["উজ্জ্বল", "চমৎকার"],
        level: "B1",
        category: "Oxford5000",
        wordType: ["Adjective"],
        definitionEn: "Very bright or very clever.",
        definitionBn: "খুব উজ্জ্বল বা বুদ্ধিদীপ্ত।",
        examplesEn: ["She gave a brilliant answer."],
        examplesBn: ["সে চমৎকার উত্তর দিয়েছে।"],
        synonyms: ["bright", "smart"],
        antonyms: ["dull"],
      },
    ];
    const blob = new Blob([JSON.stringify(sample, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "zero-english-vocabulary-sample.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  return (
    <div>
      <div className="mb-4">
        <ModeSwitch mode={mode} onChange={setMode} />
      </div>

      {mode === "bulk" ? (
        <div className={cn(CARD, "p-6 text-center space-y-4")}>
          <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <FileJson className="size-6" />
          </div>
          <p className="text-sm text-muted-foreground leading-relaxed max-w-md mx-auto">
            {t(
              'একটি .json ফাইল সিলেক্ট করুন। ফাইলে শব্দের একটি অ্যারে বা {"words": [...]} থাকতে পারে।',
              'Select a .json file containing an array of words or {"words": [...]}.'
            )}
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleBulkFile(file);
              e.target.value = "";
            }}
            className="hidden"
          />
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button
              type="button"
              disabled={importing}
              onClick={() => fileInputRef.current?.click()}
              className="rounded-full px-6 h-11 gap-2 cursor-pointer"
            >
              <Upload className="size-4" />
              {importing
                ? t("যাচাই হচ্ছে…", "Validating…")
                : t("JSON ফাইল নির্বাচন করুন", "Choose .json File")}
            </Button>
            <button
              type="button"
              onClick={downloadSample}
              className="text-sm font-semibold text-primary hover:underline cursor-pointer"
            >
              {t("স্যাম্পল JSON ডাউনলোড", "Download sample JSON")}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <WordEditor value={manualDraft} onChange={setManualDraft} />

          {manualError ? (
            <p className="text-sm text-destructive px-2">{manualError}</p>
          ) : null}

          <Button
            type="button"
            onClick={handleAddManual}
            className="w-full h-12 rounded-full text-[15.5px] font-semibold gap-2 cursor-pointer"
          >
            <BookOpen className="size-4" />
            {editingId
              ? t("ড্রাফট আপডেট করুন", "Update Draft")
              : t("কিউতে যোগ করুন", "Add to Queue")}
          </Button>
        </div>
      )}

      <div className="text-center mt-3">
        <Link
          href="/contribute/queue"
          className="inline-flex items-center gap-1 text-[15px] font-semibold text-primary px-4 py-2.5 hover:underline"
        >
          <span>
            {t(
              `কিউ দেখুন (${queueItems.length})`,
              `View Queue (${queueItems.length})`
            )}
          </span>
          <ChevronRight className="size-4" />
        </Link>
        <p className="text-xs text-muted-foreground mt-0.5">
          {t(
            "কিউতে যোগ হলে Review Queue পেজ থেকে একসাথে সাবমিট করতে পারবেন।",
            "Submit all queued drafts together from the Review Queue page."
          )}
        </p>
      </div>
    </div>
  );
}
