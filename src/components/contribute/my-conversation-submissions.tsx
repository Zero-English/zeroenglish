"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, ChevronRight, Clock, MessageSquare } from "lucide-react";
import { toast } from "sonner";
import { useT } from "@/components/language-provider";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { cn } from "@/lib/utils";

interface MyConversationItem {
  id: number;
  category: string;
  slug: string;
  english: string;
  bangla: string;
  pronunciation: string;
  level: string;
  tone: string;
  replies: string[];
  usageNote: string;
  avoidNote: string;
  isCommon: boolean;
  isPending: boolean;
}

const CARD =
  "rounded-[20px] border border-border/60 bg-card shadow-[0_1px_2px_rgba(16,24,40,0.04)]";

export function MyConversationSubmissions() {
  const t = useT();
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<MyConversationItem[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<MyConversationItem | null>(null);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    english: "",
    bangla: "",
    pronunciation: "",
    usageNote: "",
    avoidNote: "",
  });

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch(`/api/v1/conversations/mine?page=${page}&limit=10`)
      .then((res) => res.json())
      .then((json) => {
        if (cancelled) return;
        if (json.success && Array.isArray(json.data)) {
          setItems(json.data);
          setTotal(json.total ?? json.data.length);
          setTotalPages(json.totalPages ?? 1);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [page]);

  const pendingCount = items.filter((i) => i.isPending).length;
  const approvedCount = items.filter((i) => !i.isPending).length;

  function openItem(item: MyConversationItem) {
    setSelected(item);
    setEditing(false);
    setEditForm({
      english: item.english,
      bangla: item.bangla,
      pronunciation: item.pronunciation,
      usageNote: item.usageNote,
      avoidNote: item.avoidNote,
    });
  }

  async function handleUpdate() {
    if (!selected) return;
    if (!editForm.english.trim() || !editForm.bangla.trim()) {
      toast.error(
        t(
          "ইংরেজি ও বাংলা দুটিই আবশ্যক।",
          "English phrase and Bangla meaning are required."
        )
      );
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/v1/conversations/mine/${selected.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editForm),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        toast.error(json.message || t("আপডেট ব্যর্থ হয়েছে।", "Update failed."));
        return;
      }
      setItems((prev) =>
        prev.map((it) => (it.id === selected.id ? { ...it, ...json.data } : it))
      );
      setSelected(json.data);
      setEditing(false);
      toast.success(
        t(
          "আপডেট হয়েছে — পুনরায় অনুমোদনের অপেক্ষমাণ।",
          "Updated — pending approval again."
        )
      );
    } catch {
      toast.error(t("আপডেট ব্যর্থ হয়েছে।", "Failed to update."));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!selected) return;
    try {
      const res = await fetch(`/api/v1/conversations/mine/${selected.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (json.success) {
        setItems((prev) => prev.filter((it) => it.id !== selected.id));
        setTotal((c) => Math.max(0, c - 1));
        setSelected(null);
        toast.success(t("মুছে ফেলা হয়েছে।", "Deleted."));
      } else {
        toast.error(json.message || t("মুছে ফেলা ব্যর্থ হয়েছে।", "Delete failed."));
      }
    } catch {
      toast.error(t("মুছে ফেলা ব্যর্থ হয়েছে।", "Failed to delete."));
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
        <div className={cn(CARD, "p-3.5 sm:p-4 flex items-center gap-3")}>
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <MessageSquare className="size-4" />
          </div>
          <div>
            <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider block">
              {t("মোট", "Total")}
            </span>
            <span className="text-base sm:text-lg font-bold tabular-nums">{total}</span>
          </div>
        </div>
        <div className={cn(CARD, "p-3.5 sm:p-4 flex items-center gap-3")}>
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
            <Clock className="size-4" />
          </div>
          <div>
            <span className="text-[11px] font-medium text-amber-600 dark:text-amber-400 uppercase tracking-wider block">
              {t("অপেক্ষমাণ", "Pending")}
            </span>
            <span className="text-base sm:text-lg font-bold tabular-nums text-amber-600 dark:text-amber-400">
              {pendingCount}
            </span>
          </div>
        </div>
        <div className={cn(CARD, "p-3.5 sm:p-4 flex items-center gap-3")}>
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="size-4" />
          </div>
          <div>
            <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 uppercase tracking-wider block">
              {t("অনুমোদিত", "Approved")}
            </span>
            <span className="text-base sm:text-lg font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
              {approvedCount}
            </span>
          </div>
        </div>
      </div>

      <div className={cn(CARD, "overflow-hidden divide-y divide-border/50")}>
        {loading ? (
          <div className="p-8 text-center text-sm text-muted-foreground">
            {t("লোড হচ্ছে…", "Loading…")}
          </div>
        ) : items.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted-foreground">
            {t(
              "আপনি এখনো কোনো কনভারসেশন জমা দেননি।",
              "You haven't submitted any conversations yet."
            )}
          </div>
        ) : (
          items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => openItem(item)}
              className="flex items-center gap-3 px-4 py-3.5 w-full text-left hover:bg-muted/50 transition-colors cursor-pointer"
            >
              <div className="flex-1 min-w-0">
                <p className="text-[15.5px] font-semibold text-foreground truncate">
                  {item.english}
                </p>
                <p className="text-[13px] text-muted-foreground truncate mt-0.5">
                  {item.bangla} · {item.category}
                </p>
              </div>
              {item.isPending ? (
                <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11.5px] font-semibold text-amber-700 dark:text-amber-300 shrink-0">
                  {t("অপেক্ষমাণ", "Pending")}
                </span>
              ) : (
                <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11.5px] font-semibold text-emerald-700 dark:text-emerald-300 shrink-0">
                  {t("অনুমোদিত", "Approved")}
                </span>
              )}
              <ChevronRight className="size-4 text-muted-foreground/60 shrink-0" />
            </button>
          ))
        )}
      </div>

      {totalPages > 1 ? (
        <div className="flex items-center justify-between px-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            {t("‹ পূর্ববর্তী", "‹ Prev")}
          </Button>
          <span className="text-xs text-muted-foreground">
            {t(`পৃষ্ঠা ${page} / ${totalPages}`, `Page ${page} of ${totalPages}`)}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            {t("পরবর্তী ›", "Next ›")}
          </Button>
        </div>
      ) : null}

      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent className="sm:max-w-[540px]">
          {selected ? (
            <>
              <DialogHeader>
                <DialogTitle className="pr-8">{selected.english}</DialogTitle>
                <DialogDescription>
                  {selected.category} · {selected.level} · {selected.tone}
                </DialogDescription>
              </DialogHeader>

              {editing ? (
                <div className="space-y-3 py-2">
                  <div>
                    <label className="text-xs font-medium text-muted-foreground block mb-1">
                      {t("ইংরেজি বাক্য", "English phrase")}
                    </label>
                    <input
                      type="text"
                      value={editForm.english}
                      onChange={(e) =>
                        setEditForm({ ...editForm, english: e.target.value })
                      }
                      className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground block mb-1">
                      {t("বাংলা অর্থ", "Bangla meaning")}
                    </label>
                    <input
                      type="text"
                      value={editForm.bangla}
                      onChange={(e) =>
                        setEditForm({ ...editForm, bangla: e.target.value })
                      }
                      className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground block mb-1">
                      {t("উচ্চারণ", "Pronunciation")}
                    </label>
                    <input
                      type="text"
                      value={editForm.pronunciation}
                      onChange={(e) =>
                        setEditForm({ ...editForm, pronunciation: e.target.value })
                      }
                      className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground block mb-1">
                      {t("Usage note", "Usage note")}
                    </label>
                    <textarea
                      rows={2}
                      value={editForm.usageNote}
                      onChange={(e) =>
                        setEditForm({ ...editForm, usageNote: e.target.value })
                      }
                      className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground block mb-1">
                      {t("Avoid note", "Avoid note")}
                    </label>
                    <textarea
                      rows={2}
                      value={editForm.avoidNote}
                      onChange={(e) =>
                        setEditForm({ ...editForm, avoidNote: e.target.value })
                      }
                      className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5 py-2 text-sm">
                  <div>
                    <span className="text-xs text-muted-foreground block">
                      {t("বাংলা অর্থ", "Bangla")}
                    </span>
                    <p className="font-medium">{selected.bangla}</p>
                  </div>
                  {selected.pronunciation ? (
                    <div>
                      <span className="text-xs text-muted-foreground block">
                        {t("উচ্চারণ", "Pronunciation")}
                      </span>
                      <p>{selected.pronunciation}</p>
                    </div>
                  ) : null}
                  {selected.replies.length ? (
                    <div>
                      <span className="text-xs text-muted-foreground block">
                        {t("রিপ্লাই", "Replies")}
                      </span>
                      <p>{selected.replies.join(" · ")}</p>
                    </div>
                  ) : null}
                  {selected.usageNote ? (
                    <div>
                      <span className="text-xs text-muted-foreground block">
                        {t("Usage note", "Usage note")}
                      </span>
                      <p>{selected.usageNote}</p>
                    </div>
                  ) : null}
                  {selected.avoidNote ? (
                    <div>
                      <span className="text-xs text-muted-foreground block">
                        {t("Avoid note", "Avoid note")}
                      </span>
                      <p>{selected.avoidNote}</p>
                    </div>
                  ) : null}
                </div>
              )}

              <DialogFooter className="gap-2 sm:justify-between">
                {editing ? (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setEditing(false)}
                    >
                      {t("বাতিল", "Cancel")}
                    </Button>
                    <Button type="button" disabled={saving} onClick={handleUpdate}>
                      {saving ? t("সেভ হচ্ছে…", "Saving…") : t("আপডেট করুন", "Update")}
                    </Button>
                  </>
                ) : (
                  <>
                    <Button
                      type="button"
                      variant="destructive"
                      onClick={() => setConfirmOpen(true)}
                    >
                      {t("মুছুন", "Delete")}
                    </Button>
                    <Button type="button" onClick={() => setEditing(true)}>
                      {t("এডিট করুন", "Edit")}
                    </Button>
                  </>
                )}
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={t("সাবমিশন মুছে ফেলবেন?", "Delete submission?")}
        description={t(
          "এটি স্থায়ীভাবে মুছে ফেলা হবে।",
          "This will permanently delete your submitted phrase."
        )}
        confirmText={t("মুছুন", "Delete")}
        variant="danger"
        onConfirm={handleDelete}
      />
    </div>
  );
}
