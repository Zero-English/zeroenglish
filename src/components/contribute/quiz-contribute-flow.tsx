"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Brain, ChevronRight, FileJson, Upload } from "lucide-react";
import { toast } from "sonner";
import { useT } from "@/components/language-provider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { bulkQuizUploadSchema } from "@/utils/validation/zod";
import {
  QuestionEditor,
  emptyDraft,
  validateDraft,
  DRAFT_ERROR_I18N,
} from "./question-editor";
import { type DraftQuestion, QUIZ_TYPE_FALLBACKS } from "./types";
import { ModeSwitch, type ManualMode } from "./shared";
import { useContributeQueueStore } from "./contribute-queue-store";

const CARD =
  "rounded-[20px] border border-border/60 bg-card shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden";

type QuizTypeOption = { value: string; label: string };

function questionKey(text: string): string {
  return text.trim().toLowerCase();
}

export function QuizContributeFlow() {
  const [typeOptions, setTypeOptions] = useState<QuizTypeOption[]>([]);
  const [manualDraft, setManualDraft] = useState<DraftQuestion>(() =>
    emptyDraft()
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
    fetch("/api/v1/quiz/types")
      .then((res) => res.json())
      .then((json) => {
        if (json.success && Array.isArray(json.data)) {
          setTypeOptions(json.data);
        }
      })
      .catch(() => setTypeOptions(QUIZ_TYPE_FALLBACKS));
  }, []);

  useEffect(() => {
    if (editingItem && editingItem.kind === "quiz") {
      setManualDraft(editingItem.data);
      setEditingId(editingItem.id);
      setMode("manual");
      setManualError(null);
      setEditingItem(null);
    }
  }, [editingItem, setEditingItem]);

  function handleAddManual() {
    const error = validateDraft(manualDraft);
    if (error) {
      setManualError(t(...DRAFT_ERROR_I18N[error]));
      return;
    }

    const key = questionKey(manualDraft.questionText);
    const duplicate = queueItems.some(
      (q) =>
        q.kind === "quiz" &&
        q.id !== editingId &&
        questionKey(q.data.questionText) === key
    );
    if (duplicate) {
      setManualError(
        t(
          "এই প্রশ্নটি আপনার কিউতে ইতিমধ্যেই আছে।",
          "This question is already in your review queue."
        )
      );
      return;
    }

    const id =
      editingId ?? `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const subtitle = `${manualDraft.quizType} · ${manualDraft.difficultyLevel}`;

    if (editingId) {
      updateItem(editingId, {
        id,
        kind: "quiz",
        title: manualDraft.questionText.trim(),
        subtitle,
        data: { ...manualDraft, id },
      });
      setEditingId(null);
      toast(t("ড্রাফট আপডেট হয়েছে", "Draft updated in queue"));
    } else {
      addItem({
        id,
        kind: "quiz",
        title: manualDraft.questionText.trim(),
        subtitle,
        data: { ...manualDraft, id },
      });
      toast(t("কিউতে যোগ করা হয়েছে", "Added to draft queue"));
    }

    setManualDraft(emptyDraft({ quizType: manualDraft.quizType }));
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
        : body && typeof body === "object" && "questions" in body
          ? (body as { questions: unknown }).questions
          : body;

      const parsed = bulkQuizUploadSchema.safeParse(arr);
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
          .filter((q) => q.kind === "quiz")
          .map((q) => questionKey(q.data.questionText))
      );

      let added = 0;
      for (const row of parsed.data) {
        const key = questionKey(row.questionText);
        if (existingKeys.has(key)) continue;
        existingKeys.add(key);

        const draft = emptyDraft({
          quizType: row.quizType,
          questionText: row.questionText,
          options: [...row.options],
          difficultyLevel: row.difficultyLevel,
          answer: row.answer,
          explanation: row.explanation,
          class: [...row.class],
        });
        const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        addItem({
          id,
          kind: "quiz",
          title: draft.questionText,
          subtitle: `${draft.quizType} · ${draft.difficultyLevel} · Bulk`,
          data: { ...draft, id },
        });
        added++;
      }

      if (added === 0) {
        toast(
          t(
            "সবগুলো প্রশ্ন ইতিমধ্যেই কিউতে আছে।",
            "All questions were already in the queue."
          )
        );
      } else {
        toast.success(
          t(
            `${added}টি প্রশ্ন কিউতে যোগ হয়েছে।`,
            `${added} question(s) added to queue.`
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
        quizType: "Grammar",
        questionText: "She ___ to school every day.",
        options: ["go", "goes", "gone", "going"],
        answer: "goes",
        difficultyLevel: "EASY",
        explanation: "Third person singular takes -s.",
        class: ["Class6"],
      },
    ];
    const blob = new Blob([JSON.stringify(sample, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "zero-english-quiz-sample.json";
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
              'একটি .json ফাইল সিলেক্ট করুন। ফাইলে প্রশ্নের একটি অ্যারে বা {"questions": [...]} থাকতে পারে।',
              'Select a .json file containing an array of questions or {"questions": [...]}.'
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
          <QuestionEditor
            value={manualDraft}
            onChange={setManualDraft}
            typeOptions={typeOptions}
          />

          {manualError ? (
            <p className="text-sm text-destructive px-2">{manualError}</p>
          ) : null}

          <Button
            type="button"
            onClick={handleAddManual}
            className="w-full h-12 rounded-full text-[15.5px] font-semibold gap-2 cursor-pointer"
          >
            <Brain className="size-4" />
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
