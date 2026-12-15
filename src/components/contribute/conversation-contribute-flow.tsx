"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ChevronRight,
  FileJson,
  MessageSquare,
  Plus,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useT } from "@/components/language-provider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { conversationSchema } from "@/utils/validation/zod";
import { useContributeQueueStore } from "./contribute-queue-store";
import {
  ModeSwitch,
  type ManualMode,
} from "./shared";

const CONVERSATION_CATEGORIES = [
  "Greetings & First Contact",
  "Farewells & Goodbyes",
  "Small Talk & Everyday Chat",
  "Gratitude, Apologies & Requests",
  "Opinions, Agreement & Disagreement",
  "Emotions, Reactions & Emphasis",
  "Invitations, Plans & Time",
  "Travel, Directions & Getting Around",
  "Shopping, Money & Dining",
  "Study, Campus, Work & Tech",
  "Health, Emergencies & Difficult Moments",
] as const;

const CARD =
  "rounded-[20px] border border-border/60 bg-card shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden";

const SECTION_H =
  "text-[12.5px] font-semibold uppercase tracking-[0.05em] text-muted-foreground mx-4 mt-5 mb-2";

const FIELD = "px-4 py-3 border-t border-border/50 first:border-t-0";

const LABEL = "block text-[12.5px] font-medium text-muted-foreground mb-1";

const INPUT =
  "w-full bg-transparent text-[15.5px] text-foreground placeholder:text-muted-foreground/50 outline-none";

export interface DraftConversation {
  id?: string;
  category: string;
  slug: string;
  english: string;
  bangla: string;
  pronunciation: string;
  replies: string[];
  level: "beginner" | "intermediate";
  tone: "casual" | "formal" | "neutral" | "religious";
  tags: string[];
  usageNote: string;
  avoidNote: string;
  isCommon: boolean;
}

function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function emptyConvDraft(): DraftConversation {
  return {
    category: CONVERSATION_CATEGORIES[0],
    slug: "",
    english: "",
    bangla: "",
    pronunciation: "",
    replies: [""],
    level: "beginner",
    tone: "neutral",
    tags: [],
    usageNote: "",
    avoidNote: "",
    isCommon: true,
  };
}

export function ConversationContributeFlow() {
  const t = useT();
  const [mode, setMode] = useState<ManualMode>("manual");
  const [draft, setDraft] = useState<DraftConversation>(() => emptyConvDraft());
  const [tagsInput, setTagsInput] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const queueItems = useContributeQueueStore((s) => s.items);
  const editingItem = useContributeQueueStore((s) => s.editingItem);
  const addItem = useContributeQueueStore((s) => s.addItem);
  const updateItem = useContributeQueueStore((s) => s.updateItem);
  const setEditingItem = useContributeQueueStore((s) => s.setEditingItem);

  useEffect(() => {
    if (editingItem && editingItem.kind === "conversation") {
      setDraft({
        ...editingItem.data,
        replies: editingItem.data.replies.length
          ? editingItem.data.replies
          : [""],
      });
      setTagsInput(editingItem.data.tags.join(", "));
      setSlugTouched(true);
      setEditingId(editingItem.id);
      setMode("manual");
      setEditingItem(null);
    }
  }, [editingItem, setEditingItem]);

  function handleAddToQueue() {
    const en = draft.english.trim();
    const bn = draft.bangla.trim();
    if (!en || !bn) {
      setError(
        t(
          "ইংরেজি বাক্য ও বাংলা অর্থ দুটিই আবশ্যক।",
          "English phrase and Bangla meaning are both required."
        )
      );
      return;
    }

    const replies = draft.replies.map((r) => r.trim()).filter(Boolean);
    if (replies.length > 3) {
      setError(
        t("রিপ্লাই সর্বোচ্চ ৩টি হতে পারবে।", "Replies can be at most 3.")
      );
      return;
    }

    const finalSlug = (draft.slug.trim() || slugify(en)).slice(0, 120);
    if (!finalSlug) {
      setError(t("সঠিক একটি slug লিখুন।", "Please provide a valid slug."));
      return;
    }

    const tags = tagsInput
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean);

    const normalized: DraftConversation = {
      ...draft,
      english: en,
      bangla: bn,
      pronunciation: draft.pronunciation.trim(),
      slug: finalSlug,
      replies,
      tags,
      usageNote: draft.usageNote.trim(),
      avoidNote: draft.avoidNote.trim(),
    };

    const id =
      editingId ?? `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    if (editingId) {
      updateItem(editingId, {
        id,
        kind: "conversation",
        title: en,
        subtitle: normalized.category,
        data: normalized,
      });
      setEditingId(null);
      toast(t("ড্রাফট আপডেট হয়েছে", "Draft updated in queue"));
    } else {
      addItem({
        id,
        kind: "conversation",
        title: en,
        subtitle: normalized.category,
        data: normalized,
      });
      toast(t("কিউতে যোগ করা হয়েছে", "Added to draft queue"));
    }

    setError(null);
    setDraft(emptyConvDraft());
    setTagsInput("");
    setSlugTouched(false);
  }

  function handleBulkFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ""));
        const arr = Array.isArray(parsed) ? parsed : parsed?.conversations;
        if (!Array.isArray(arr) || !arr.length) {
          toast.error(
            t("ফাইলে কোনো বৈধ তালিকা নেই।", "No valid array found in JSON.")
          );
          return;
        }
        let added = 0;
        for (const item of arr) {
          const check = conversationSchema.safeParse({
            ...item,
            slug: item.slug || slugify(item.english || ""),
          });
          if (check.success) {
            addItem({
              id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              kind: "conversation",
              title: check.data.english,
              subtitle: `${check.data.category} · Bulk`,
              data: check.data,
            });
            added++;
          }
        }
        if (!added) {
          toast.error(
            t("কোনো বৈধ কনভারসেশন পাওয়া যায়নি।", "No valid conversations found.")
          );
          return;
        }
        toast.success(
          t(
            `${added}টি আইটেম কিউতে যোগ হয়েছে।`,
            `${added} item(s) added to queue.`
          )
        );
      } catch {
        toast.error(t("JSON ফাইল পড়া যায়নি।", "Invalid JSON file."));
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  }

  function downloadSample() {
    const sample = [
      {
        category: CONVERSATION_CATEGORIES[0],
        slug: "nice-to-meet-you",
        english: "Nice to meet you.",
        bangla: "আপনার সঙ্গে পরিচিত হয়ে ভালো লাগল।",
        pronunciation: "নাইস টু মিট ইউ",
        replies: ["Nice to meet you too."],
        level: "beginner",
        tone: "neutral",
        tags: ["introduction"],
        usageNote: "প্রথম পরিচয়ে ব্যবহার করুন।",
        avoidNote: "প্রতিদিন দেখা হলে দরকার নেই।",
        isCommon: true,
      },
    ];
    const blob = new Blob([JSON.stringify(sample, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "zero-english-conversation-sample.json";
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
              'একটি .json ফাইল সিলেক্ট করুন। ফাইলে একটি অ্যারে বা {"conversations": [...]} থাকতে পারে।',
              'Select a .json file containing an array or {"conversations": [...]}.'
            )}
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleBulkFile}
            className="hidden"
          />
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="rounded-full px-6 h-11 gap-2 cursor-pointer"
            >
              <Upload className="size-4" />
              {t("JSON ফাইল নির্বাচন করুন", "Choose .json File")}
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
        <div className="space-y-1">
          <div className={SECTION_H}>{t("বাক্য", "Phrase")}</div>
          <div className={CARD}>
            <div className={FIELD}>
              <label className={LABEL}>{t("ক্যাটাগরি", "Category")}</label>
              <select
                value={draft.category}
                onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                className={cn(INPUT, "cursor-pointer")}
              >
                {CONVERSATION_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat} className="bg-card text-foreground">
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className={FIELD}>
              <label className={LABEL}>
                {t("ইংরেজি বাক্য *", "English phrase *")}
              </label>
              <input
                type="text"
                value={draft.english}
                onChange={(e) => {
                  const val = e.target.value;
                  setDraft((prev) => ({
                    ...prev,
                    english: val,
                    slug: slugTouched ? prev.slug : slugify(val),
                  }));
                }}
                placeholder="e.g. How's it going?"
                className={INPUT}
              />
            </div>

            <div className={FIELD}>
              <label className={LABEL}>
                {t("বাংলা অর্থ *", "Bangla meaning *")}
              </label>
              <input
                type="text"
                value={draft.bangla}
                onChange={(e) => setDraft({ ...draft, bangla: e.target.value })}
                placeholder="কেমন চলছে?"
                className={INPUT}
              />
            </div>

            <div className={FIELD}>
              <label className={LABEL}>
                {t("উচ্চারণ (বাংলায়)", "Pronunciation (বাংলা)")}
              </label>
              <input
                type="text"
                value={draft.pronunciation}
                onChange={(e) =>
                  setDraft({ ...draft, pronunciation: e.target.value })
                }
                placeholder="হাউজ ইট গোয়িং"
                className={INPUT}
              />
            </div>

            <div className={FIELD}>
              <label className={LABEL}>
                {t("Slug (ইউনিক)", "Slug (auto, unique)")}
              </label>
              <input
                type="text"
                value={draft.slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setDraft({ ...draft, slug: e.target.value });
                }}
                placeholder="auto-from-english"
                className={INPUT}
              />
            </div>
          </div>

          <div className={SECTION_H}>{t("শ্রেণিবিভাগ", "Classification")}</div>
          <div className={CARD}>
            <div className={FIELD}>
              <label className={LABEL}>{t("লেভেল", "Level")}</label>
              <div className="grid grid-cols-2 gap-0.5 rounded-[11px] bg-muted p-0.5">
                {(["beginner", "intermediate"] as const).map((lv) => (
                  <button
                    key={lv}
                    type="button"
                    onClick={() => setDraft({ ...draft, level: lv })}
                    className={cn(
                      "min-h-[34px] rounded-[9px] text-[13.5px] font-medium capitalize transition-all cursor-pointer",
                      draft.level === lv
                        ? "bg-card text-foreground font-semibold shadow-xs"
                        : "text-muted-foreground"
                    )}
                  >
                    {lv}
                  </button>
                ))}
              </div>
            </div>

            <div className={FIELD}>
              <label className={LABEL}>{t("টোন", "Tone")}</label>
              <div className="grid grid-cols-4 gap-0.5 rounded-[11px] bg-muted p-0.5">
                {(["casual", "formal", "neutral", "religious"] as const).map(
                  (tn) => (
                    <button
                      key={tn}
                      type="button"
                      onClick={() => setDraft({ ...draft, tone: tn })}
                      className={cn(
                        "min-h-[34px] rounded-[9px] text-[13px] font-medium capitalize transition-all cursor-pointer",
                        draft.tone === tn
                          ? "bg-card text-foreground font-semibold shadow-xs"
                          : "text-muted-foreground"
                      )}
                    >
                      {tn}
                    </button>
                  )
                )}
              </div>
            </div>

            <div className={cn(FIELD, "flex items-center justify-between gap-3")}>
              <span className="text-[15px] font-medium text-foreground">
                {t("কমন ফ্রেজ (Common phrase)", "Common phrase")}
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={draft.isCommon}
                onClick={() =>
                  setDraft({ ...draft, isCommon: !draft.isCommon })
                }
                className={cn(
                  "relative h-[31px] w-[51px] shrink-0 rounded-full transition-colors cursor-pointer",
                  draft.isCommon ? "bg-primary" : "bg-muted-foreground/30"
                )}
              >
                <span
                  className={cn(
                    "absolute top-[2px] size-[27px] rounded-full bg-white shadow-xs transition-all",
                    draft.isCommon ? "left-[22px]" : "left-[2px]"
                  )}
                />
              </button>
            </div>

            <div className={FIELD}>
              <label className={LABEL}>
                {t("ট্যাগ (কমা দিয়ে আলাদা)", "Tags (comma separated)")}
              </label>
              <input
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="greeting, friends"
                className={INPUT}
              />
            </div>
          </div>

          <div className={SECTION_H}>{t("রিপ্লাই ও নোটস", "Replies & Notes")}</div>
          <div className={CARD}>
            <div className={FIELD}>
              <label className={LABEL}>
                {t("রিপ্লাই (১–৩টি)", "Replies (1–3)")}
              </label>
              <div className="space-y-2">
                {draft.replies.map((rep, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={rep}
                      onChange={(e) => {
                        const next = [...draft.replies];
                        next[idx] = e.target.value;
                        setDraft({ ...draft, replies: next });
                      }}
                      placeholder={t("স্বাভাবিক একটি উত্তর", "A natural reply")}
                      className="flex-1 bg-transparent border-b border-border/50 py-1.5 text-[15px] outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (draft.replies.length <= 1) {
                          setDraft({ ...draft, replies: [""] });
                          return;
                        }
                        setDraft({
                          ...draft,
                          replies: draft.replies.filter((_, i) => i !== idx),
                        });
                      }}
                      className="size-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer"
                      aria-label="Remove reply"
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>
                ))}
                {draft.replies.length < 3 ? (
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({ ...draft, replies: [...draft.replies, ""] })
                    }
                    className="inline-flex items-center gap-1 text-sm font-semibold text-primary pt-1 cursor-pointer"
                  >
                    <Plus className="size-4" />
                    {t("রিপ্লাই যোগ করুন", "Add reply")}
                  </button>
                ) : null}
              </div>
            </div>

            <div className={FIELD}>
              <label className={LABEL}>
                {t("কখন ব্যবহার করবেন (Usage note)", "Usage note")}
              </label>
              <textarea
                rows={2}
                value={draft.usageNote}
                onChange={(e) =>
                  setDraft({ ...draft, usageNote: e.target.value })
                }
                placeholder={t(
                  "কখন ও কীভাবে ব্যবহার করবেন...",
                  "When to use this phrase..."
                )}
                className={cn(INPUT, "resize-y leading-relaxed")}
              />
            </div>

            <div className={FIELD}>
              <label className={LABEL}>
                {t("কখন এড়িয়ে চলবেন (Avoid note)", "Avoid note")}
              </label>
              <textarea
                rows={2}
                value={draft.avoidNote}
                onChange={(e) =>
                  setDraft({ ...draft, avoidNote: e.target.value })
                }
                placeholder={t("কখন ব্যবহার এড়িয়ে চলবেন...", "When to avoid...")}
                className={cn(INPUT, "resize-y leading-relaxed")}
              />
            </div>
          </div>

          {error ? (
            <p className="text-sm text-destructive px-2 pt-2">{error}</p>
          ) : null}

          <div className="pt-4">
            <Button
              type="button"
              onClick={handleAddToQueue}
              className="w-full h-12 rounded-full text-[15.5px] font-semibold gap-2 cursor-pointer"
            >
              <MessageSquare className="size-4" />
              {editingId
                ? t("ড্রাফট আপডেট করুন", "Update Draft")
                : t("কিউতে যোগ করুন", "Add to Queue")}
            </Button>
          </div>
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
