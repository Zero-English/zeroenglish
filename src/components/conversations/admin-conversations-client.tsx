"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  CONVERSATION_TONES,
  categoryToSlug,
  type ConversationItem,
  type ConversationLevel,
  type ConversationTone,
} from "@/types/conversation";
import { useSpeak } from "@/lib/use-speak";
import styles from "./admin-conversations.module.css";

function ChevronIcon() {
  return (
    <span className={styles["adm-chev"]}>
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M9 5l7 7-7 7" />
      </svg>
    </span>
  );
}

function SpeakerIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M4 9v6h4l5 4V5L8 9H4z" />
      <path
        d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12"
        stroke="currentColor"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  );
}

function BackArrow() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M15 5l-7 7 7 7" />
    </svg>
  );
}

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/['\u2019]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function parseTags(v: string) {
  const out: string[] = [];
  v.split(",").forEach((t) => {
    const trimmed = t.trim().toLowerCase();
    if (trimmed && !out.includes(trimmed)) out.push(trimmed);
  });
  return out;
}

interface DraftState {
  id: number;
  category: string;
  slug: string;
  level: ConversationLevel;
  tone: ConversationTone;
  tags: string[];
  tagsInput: string;
  english: string;
  bangla: string;
  pronunciation: string;
  replies: string[];
  usageNote: string;
  avoidNote: string;
  isCommon: boolean;
}

function itemToDraft(item: ConversationItem): DraftState {
  return {
    id: item.id,
    category: item.category,
    slug: item.slug,
    level: item.level,
    tone: item.tone,
    tags: [...item.tags],
    tagsInput: item.tags.join(", "),
    english: item.english,
    bangla: item.bangla,
    pronunciation: item.pronunciation,
    replies: item.replies.length > 0 ? [...item.replies] : [""],
    usageNote: item.usageNote,
    avoidNote: item.avoidNote,
    isCommon: item.isCommon,
  };
}

type AdminView = "home" | "form" | "picker" | "preview";
type PickerMode = "filter" | "category" | "tone";

export function AdminConversationsClient({
  initialData,
  initialCategory = "__all__",
  initialCategoryLabel,
  initialMode = "home",
  initialItem,
  backHref = "/admin/conversations",
}: {
  initialData: ConversationItem[];
  initialCategory?: string;
  initialCategoryLabel?: string;
  initialMode?: "home" | "new" | "edit";
  initialItem?: ConversationItem;
  backHref?: string;
}) {
  const router = useRouter();
  const speak = useSpeak();
  const [data, setData] = useState<ConversationItem[]>(initialData);

  const categories = useMemo(() => {
    const set = new Set<string>();
    data.forEach((d) => {
      if (d.category) set.add(d.category);
    });
    return Array.from(set);
  }, [data]);

  const nextId = useMemo(() => {
    let m = 0;
    data.forEach((d) => {
      if (d.id > m) m = d.id;
    });
    return m + 1;
  }, [data]);

  const [view, setView] = useState<AdminView>(
    initialMode === "new" || initialMode === "edit" ? "form" : "home"
  );
  const [adminQuery, setAdminQuery] = useState("");
  const [adminCat] = useState(initialCategory);
  const [exportSub, setExportSub] = useState<string | null>(null);
  const [importSub, setImportSub] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [newCategoryInput, setNewCategoryInput] = useState("");

  const [draft, setDraft] = useState<DraftState | null>(() => {
    if (initialMode === "edit" && initialItem) {
      return itemToDraft(initialItem);
    }
    if (initialMode === "new") {
      return {
        id: nextId,
        category:
          initialCategory !== "__all__" && initialCategory !== "__common__"
            ? initialCategory
            : categories[0] || "",
        slug: "",
        level: "beginner",
        tone: "neutral",
        tags: [],
        tagsInput: "",
        english: "",
        bangla: "",
        pronunciation: "",
        replies: [""],
        usageNote: "",
        avoidNote: "",
        isCommon: initialCategory === "__common__",
      };
    }
    return null;
  });
  const [draftIsNew] = useState(initialMode === "new");
  const [slugTouched, setSlugTouched] = useState(initialMode === "edit");
  const [saveAttempted, setSaveAttempted] = useState(false);
  const [deleteArmed, setDeleteArmed] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [pickerMode, setPickerMode] = useState<PickerMode>("filter");

  const searchRef = useRef<HTMLInputElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  const catCount = (cat: string) => data.filter((d) => d.category === cat).length;
  const commonCount = useMemo(() => data.filter((d) => d.isCommon).length, [data]);

  const filteredList = useMemo(() => {
    const q = adminQuery.trim().toLowerCase();
    return data.filter((d) => {
      if (adminCat === "__common__" && !d.isCommon) return false;
      if (adminCat !== "__all__" && adminCat !== "__common__" && d.category !== adminCat) {
        return false;
      }
      if (!q) return true;
      const hay =
        `${d.english} ${d.bangla} ${d.pronunciation} ${d.category} ${d.tags.join(" ")}`.toLowerCase();
      return hay.includes(q);
    });
  }, [data, adminCat, adminQuery]);

  const scrollTop = () => {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    }
  };

  const errors = useMemo(() => {
    if (!draft) return {};
    const e: Record<string, string> = {};
    if (!draft.category.trim()) e.category = "Category is required.";
    if (!draft.english.trim()) e.english = "English phrase is required.";
    if (!draft.bangla.trim()) e.bangla = "Bangla meaning is required.";
    if (!draft.pronunciation.trim()) e.pron = "Pronunciation is required.";
    if (!draft.tags.length) e.tags = "Add at least one tag.";
    if (!draft.replies.some((r) => r.trim())) e.replies = "Add at least one reply.";
    if (!draft.usageNote.trim()) e.usage = "Usage note is required.";
    if (!draft.avoidNote.trim()) e.avoid = "Avoid note is required.";
    const s = draft.slug.trim();
    if (!s) {
      e.slug = "Slug is required.";
    } else if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s)) {
      e.slug = "Use lowercase letters, numbers and hyphens only.";
    } else if (data.some((d) => d.slug === s && d.id !== draft.id)) {
      e.slug = "This slug is already used by another phrase.";
    }
    return e;
  }, [draft, data]);

  const hasErrors = Object.keys(errors).length > 0;

  const saveDraft = async () => {
    if (!draft) return;
    if (hasErrors) {
      setSaveAttempted(true);
      return;
    }

    const payload = {
      category: draft.category.trim(),
      slug: draft.slug.trim(),
      level: draft.level,
      tone: draft.tone,
      tags: draft.tags,
      english: draft.english.trim(),
      bangla: draft.bangla.trim(),
      pronunciation: draft.pronunciation.trim(),
      replies: draft.replies.map((r) => r.trim()).filter(Boolean),
      usageNote: draft.usageNote.trim(),
      avoidNote: draft.avoidNote.trim(),
      isCommon: draft.isCommon,
    };

    setIsSaving(true);
    try {
      if (draftIsNew) {
        const res = await fetch("/api/v1/conversations/admin", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const json = await res.json();
        if (!res.ok || !json.success) {
          throw new Error(json.message || "Failed to create phrase");
        }
        toast.success("Phrase added");
      } else {
        const res = await fetch(`/api/v1/conversations/admin/${draft.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const json = await res.json();
        if (!res.ok || !json.success) {
          throw new Error(json.message || "Failed to update phrase");
        }
        toast.success("Phrase updated");
      }
      router.push(backHref);
      router.refresh();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to save phrase";
      toast.error(message);
    } finally {
      setIsSaving(false);
    }
  };

  const duplicateDraft = async () => {
    if (!draft || draftIsNew) return;
    setIsSaving(true);
    try {
      const res = await fetch(`/api/v1/conversations/admin/${draft.id}/duplicate`, {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to duplicate phrase");
      }
      const copy: ConversationItem = json.data;
      toast.success("Phrase duplicated");
      router.push(`/admin/conversations/categories/${copy.slug}`);
      router.refresh();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to duplicate phrase";
      toast.error(message);
    } finally {
      setIsSaving(false);
    }
  };

  const deleteDraft = async () => {
    if (!draft || draftIsNew) return;
    if (!deleteArmed) {
      setDeleteArmed(true);
      return;
    }

    setIsSaving(true);
    try {
      const res = await fetch(`/api/v1/conversations/admin/${draft.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to delete phrase");
      }
      toast.success("Phrase deleted");
      router.push(backHref);
      router.refresh();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to delete phrase";
      toast.error(message);
    } finally {
      setIsSaving(false);
    }
  };

  const exportJSON = () => {
    const payload = JSON.stringify({ conversations: data }, null, 2);
    try {
      const blob = new Blob([payload], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "conversations.json";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 3000);
    } catch {
      // ignore
    }

    const resetLabel = (msg: string) => {
      setExportSub(msg);
      setTimeout(() => setExportSub(null), 3000);
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(payload).then(
        () => resetLabel("Downloaded · also copied to clipboard"),
        () => resetLabel("Downloaded conversations.json")
      );
    } else {
      resetLabel("Downloaded conversations.json");
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setIsImporting(true);
    setImportSub("Importing...");
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await fetch("/api/v1/conversations/admin/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to import JSON");
      }
      setData(json.data);
      const count = typeof json.insertedCount === "number" ? json.insertedCount : 0;
      toast.success(`Imported ${count} new ${count === 1 ? "phrase" : "phrases"}`);
      setImportSub(`Imported ${count} new ${count === 1 ? "phrase" : "phrases"}`);
      router.refresh();
      setTimeout(() => setImportSub(null), 3500);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Invalid JSON file";
      toast.error(message);
      setImportSub(null);
    } finally {
      setIsImporting(false);
    }
  };

  const openPicker = (mode: PickerMode) => {
    setNewCategoryInput("");
    setPickerMode(mode);
    setView("picker");
    scrollTop();
  };

  const addPhraseHref =
    adminCat === "__all__"
      ? "/admin/conversations/new"
      : adminCat === "__common__"
      ? "/admin/conversations/new?common=true"
      : `/admin/conversations/new?category=${encodeURIComponent(adminCat)}`;

  const learnerHref =
    adminCat === "__all__"
      ? "/conversations"
      : adminCat === "__common__"
      ? "/conversations/common"
      : `/conversations/${categoryToSlug(adminCat)}`;

  return (
    <div className={styles["adm-root"]}>
      <div className={styles["adm-container"]}>
        {/* ADMIN: HOME OR CATEGORY VIEW */}
        {view === "home" && (
          <section>
            {adminCat !== "__all__" && (
              <Link href="/admin/conversations" className={styles["adm-textbtn"]}>
                <BackArrow />
                All Conversations
              </Link>
            )}
            <h2 className={styles["adm-h"]}>
              {initialCategoryLabel ||
                (adminCat === "__all__" ? "Conversations Admin" : adminCat)}
            </h2>
            <p className={styles["adm-sub"]}>
              {adminCat === "__all__"
                ? `${data.length} phrases · ${categories.length} categories · ${commonCount} common`
                : `${filteredList.length} ${filteredList.length === 1 ? "phrase" : "phrases"} in this category`}
            </p>

            <Link
              href={addPhraseHref}
              className={`${styles["adm-btn"]} ${styles["adm-btn-primary"]} ${styles["adm-add-phrase-btn"]}`}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
              >
                <path d="M12 5v14M5 12h14" />
              </svg>
              Add Phrase
            </Link>

            <div className={styles["adm-searchwrap"]}>
              <span className={styles["adm-search-ic"]} aria-hidden="true">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                >
                  <circle cx="11" cy="11" r="7" />
                  <path d="M20 20l-3.5-3.5" />
                </svg>
              </span>
              <input
                ref={searchRef}
                type="text"
                inputMode="search"
                enterKeyHint="search"
                placeholder="Search"
                autoComplete="off"
                aria-label="Search phrases"
                value={adminQuery}
                onChange={(e) => setAdminQuery(e.target.value)}
              />
              {adminQuery.length > 0 && (
                <button
                  type="button"
                  className={styles["adm-search-clear"]}
                  aria-label="Clear search"
                  onClick={() => {
                    setAdminQuery("");
                    searchRef.current?.focus();
                  }}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <circle cx="12" cy="12" r="9" fill="#AEAEB2" />
                    <path
                      d="M9 9l6 6M15 9l-6 6"
                      stroke="#fff"
                      strokeWidth="2"
                      strokeLinecap="round"
                      fill="none"
                    />
                  </svg>
                </button>
              )}
            </div>

            <div className={styles["adm-group"]} style={{ marginTop: 14 }}>
              <button
                type="button"
                className={styles["adm-row"]}
                onClick={() => openPicker("filter")}
              >
                <span className={styles["adm-rt"]}>
                  <b className="norm">Category</b>
                </span>
                <span className={styles["adm-rowval"]}>
                  {adminCat === "__all__"
                    ? "All Categories"
                    : adminCat === "__common__"
                    ? "Common Phrases"
                    : adminCat}
                </span>
                <ChevronIcon />
              </button>
            </div>

            <div className={styles["adm-section-h"]}>
              Phrases{" "}
              <span className={styles["adm-count"]}>
                {filteredList.length} {filteredList.length === 1 ? "phrase" : "phrases"}
              </span>
            </div>
            <div className={`${styles["adm-group"]} ${styles["adm-list-grid"]}`}>
              {filteredList.length > 0 ? (
                filteredList.map((d) => (
                  <Link
                    key={d.id}
                    href={`/admin/conversations/categories/${d.slug}`}
                    className={styles["adm-row"]}
                  >
                    <span className={styles["adm-rt"]}>
                      <b>{d.english}</b>
                      <span>
                        {d.category} · {cap(d.level)}
                        {d.isCommon ? (
                          <>
                            {" · "}
                            <i className={styles["adm-common-mark"]}>Common</i>
                          </>
                        ) : null}
                      </span>
                    </span>
                    <ChevronIcon />
                  </Link>
                ))
              ) : (
                <div className={styles["adm-text-row"]} style={{ color: "var(--adm-label-2)" }}>
                  No phrases yet. Tap &ldquo;Add Phrase&rdquo; to create one.
                </div>
              )}
            </div>

            <div className={styles["adm-section-h"]}>Library</div>
            <div className={`${styles["adm-group"]} ${styles["adm-library-group"]}`}>
              <Link href={learnerHref} className={styles["adm-row"]}>
                <span className={styles["adm-rt"]}>
                  <b className="norm">View Learner Page</b>
                </span>
                <ChevronIcon />
              </Link>
              <button
                type="button"
                className={styles["adm-row"]}
                disabled={isImporting}
                onClick={() => importInputRef.current?.click()}
              >
                <span className={styles["adm-rt"]}>
                  <b className="norm">Import JSON</b>
                  <span>{importSub || "Upload a .json file to add phrases"}</span>
                </span>
                <ChevronIcon />
              </button>
              <button type="button" className={styles["adm-row"]} onClick={exportJSON}>
                <span className={styles["adm-rt"]}>
                  <b className="norm">Export JSON</b>
                  <span>{exportSub || `Download the full dataset · ${data.length} phrases`}</span>
                </span>
                <ChevronIcon />
              </button>
              <input
                ref={importInputRef}
                type="file"
                accept=".json,application/json"
                style={{ display: "none" }}
                onChange={handleImportFile}
              />
            </div>
          </section>
        )}

        {/* ADMIN: ADD / EDIT FORM */}
        {view === "form" && draft && (
          <section>
            <Link href={backHref} className={styles["adm-textbtn"]}>
              <BackArrow />
              Cancel
            </Link>
            <h2 className={styles["adm-h"]}>{draftIsNew ? "Add Phrase" : "Edit Phrase"}</h2>
            <p className={styles["adm-sub"]}>
              {draftIsNew ? `ID ${draft.id} · assigned automatically` : `ID ${draft.id}`}
            </p>

            <div className={styles["adm-form-pair"]}>
              <div className={styles["adm-form-block"]}>
                <div className={styles["adm-section-h"]}>Phrase</div>
                <div className={styles["adm-group"]}>
                  <div className={styles["adm-field"]}>
                    <label htmlFor="fEnglish">English</label>
                    <input
                      id="fEnglish"
                      type="text"
                      autoComplete="off"
                      placeholder="Type the English phrase"
                      value={draft.english}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDraft((prev) =>
                          prev
                            ? {
                                ...prev,
                                english: val,
                                slug: !slugTouched ? slugify(val) : prev.slug,
                              }
                            : null
                        );
                      }}
                    />
                    {saveAttempted && errors.english && (
                      <p className={styles["adm-err"]}>{errors.english}</p>
                    )}
                  </div>

                  <div className={styles["adm-field"]}>
                    <label htmlFor="fBangla">Bangla meaning</label>
                    <input
                      id="fBangla"
                      className={styles["adm-bn"]}
                      type="text"
                      autoComplete="off"
                      placeholder="বাংলা অর্থ"
                      value={draft.bangla}
                      onChange={(e) =>
                        setDraft((prev) => (prev ? { ...prev, bangla: e.target.value } : null))
                      }
                    />
                    {saveAttempted && errors.bangla && (
                      <p className={styles["adm-err"]}>{errors.bangla}</p>
                    )}
                  </div>

                  <div className={styles["adm-field"]}>
                    <label htmlFor="fPron">Pronunciation</label>
                    <input
                      id="fPron"
                      className={styles["adm-bn"]}
                      type="text"
                      autoComplete="off"
                      placeholder="বাংলা উচ্চারণ"
                      value={draft.pronunciation}
                      onChange={(e) =>
                        setDraft((prev) =>
                          prev ? { ...prev, pronunciation: e.target.value } : null
                        )
                      }
                    />
                    {saveAttempted && errors.pron && (
                      <p className={styles["adm-err"]}>{errors.pron}</p>
                    )}
                  </div>
                </div>
              </div>

              <div className={styles["adm-form-block"]}>
                <div className={styles["adm-section-h"]}>Classification</div>
                <div className={styles["adm-group"]}>
                  <button
                    type="button"
                    className={styles["adm-row"]}
                    onClick={() => openPicker("category")}
                  >
                    <span className={styles["adm-rt"]}>
                      <b className="norm">Category</b>
                      {saveAttempted && errors.category && (
                        <span style={{ color: "#FF3B30" }}>{errors.category}</span>
                      )}
                    </span>
                    <span className={styles["adm-rowval"]}>
                      {draft.category || "Select or add"}
                    </span>
                    <ChevronIcon />
                  </button>

                  <div className={styles["adm-field"]}>
                    <label>Level</label>
                    <div className={styles["adm-seg"]}>
                      <button
                        type="button"
                        className={draft.level === "beginner" ? styles.on : ""}
                        onClick={() =>
                          setDraft((prev) => (prev ? { ...prev, level: "beginner" } : null))
                        }
                      >
                        Beginner
                      </button>
                      <button
                        type="button"
                        className={draft.level === "intermediate" ? styles.on : ""}
                        onClick={() =>
                          setDraft((prev) => (prev ? { ...prev, level: "intermediate" } : null))
                        }
                      >
                        Intermediate
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    className={styles["adm-row"]}
                    onClick={() => openPicker("tone")}
                  >
                    <span className={styles["adm-rt"]}>
                      <b className="norm">Tone</b>
                    </span>
                    <span className={styles["adm-rowval"]}>{cap(draft.tone)}</span>
                    <ChevronIcon />
                  </button>

                  <div className={`${styles["adm-field"]} ${styles["adm-switch-field"]}`}>
                    <span className={styles["adm-switch-label"]}>Common phrase</span>
                    <button
                      type="button"
                      className={`${styles["adm-switch"]} ${draft.isCommon ? styles.on : ""}`}
                      role="switch"
                      aria-checked={draft.isCommon}
                      aria-label="Common phrase"
                      onClick={() =>
                        setDraft((prev) =>
                          prev ? { ...prev, isCommon: !prev.isCommon } : null
                        )
                      }
                    >
                      <span className={styles["adm-switch-knob"]} />
                    </button>
                  </div>

                  <div className={styles["adm-field"]}>
                    <label htmlFor="fTags">Tags</label>
                    <input
                      id="fTags"
                      type="text"
                      autoComplete="off"
                      placeholder="Comma separated, e.g. greeting, morning"
                      value={draft.tagsInput}
                      onChange={(e) => {
                        const v = e.target.value;
                        setDraft((prev) =>
                          prev ? { ...prev, tagsInput: v, tags: parseTags(v) } : null
                        );
                      }}
                    />
                    {saveAttempted && errors.tags && (
                      <p className={styles["adm-err"]}>{errors.tags}</p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className={styles["adm-form-pair"]}>
              <div className={styles["adm-form-block"]}>
                <div className={styles["adm-section-h"]}>Replies</div>
                <div className={styles["adm-group"]}>
                  {draft.replies.map((r, i) => (
                    <div key={i} className={styles["adm-field"]}>
                      <label>Reply {i + 1}</label>
                      <div className={styles["adm-reply-flex"]}>
                        <input
                          type="text"
                          placeholder="A reply learners can say back"
                          autoComplete="off"
                          value={r}
                          onChange={(e) => {
                            const val = e.target.value;
                            setDraft((prev) => {
                              if (!prev) return null;
                              const next = [...prev.replies];
                              next[i] = val;
                              return { ...prev, replies: next };
                            });
                          }}
                        />
                        {draft.replies.length > 1 && (
                          <button
                            type="button"
                            className={styles["adm-reply-del"]}
                            aria-label="Remove reply"
                            onClick={() =>
                              setDraft((prev) => {
                                if (!prev) return null;
                                const next = [...prev.replies];
                                next.splice(i, 1);
                                return { ...prev, replies: next };
                              })
                            }
                          >
                            <svg
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2.4"
                              strokeLinecap="round"
                            >
                              <path d="M6 12h12" />
                            </svg>
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                  {draft.replies.length < 3 && (
                    <div className={styles["adm-field"]}>
                      <button
                        type="button"
                        className={styles["adm-add-reply"]}
                        onClick={() =>
                          setDraft((prev) =>
                            prev && prev.replies.length < 3
                              ? { ...prev, replies: [...prev.replies, ""] }
                              : prev
                          )
                        }
                      >
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                        >
                          <path d="M12 5v14M5 12h14" />
                        </svg>
                        Add Reply
                      </button>
                    </div>
                  )}
                </div>
                {saveAttempted && errors.replies && (
                  <p className={`${styles["adm-err"]} ${styles["adm-pad-err"]}`}>
                    {errors.replies}
                  </p>
                )}
              </div>

              <div className={styles["adm-form-block"]}>
                <div className={styles["adm-section-h"]}>Notes</div>
                <div className={styles["adm-group"]}>
                  <div className={styles["adm-field"]}>
                    <label htmlFor="fUsage">
                      Usage note · <span className={styles["adm-bn"]}>কখন ব্যবহার করবেন</span>
                    </label>
                    <textarea
                      id="fUsage"
                      className={styles["adm-bn"]}
                      rows={3}
                      placeholder="কখন ও কার সঙ্গে ব্যবহার করবেন"
                      value={draft.usageNote}
                      onChange={(e) =>
                        setDraft((prev) => (prev ? { ...prev, usageNote: e.target.value } : null))
                      }
                    />
                    {saveAttempted && errors.usage && (
                      <p className={styles["adm-err"]}>{errors.usage}</p>
                    )}
                  </div>

                  <div className={styles["adm-field"]}>
                    <label htmlFor="fAvoid">
                      Avoid note · <span className={styles["adm-bn"]}>কখন এড়িয়ে চলবেন</span>
                    </label>
                    <textarea
                      id="fAvoid"
                      className={styles["adm-bn"]}
                      rows={3}
                      placeholder="কখন বা কোথায় এড়িয়ে চলবেন"
                      value={draft.avoidNote}
                      onChange={(e) =>
                        setDraft((prev) => (prev ? { ...prev, avoidNote: e.target.value } : null))
                      }
                    />
                    {saveAttempted && errors.avoid && (
                      <p className={styles["adm-err"]}>{errors.avoid}</p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className={styles["adm-section-h"]}>Slug</div>
            <div className={styles["adm-group"]}>
              <div className={styles["adm-field"]}>
                <input
                  id="fSlug"
                  type="text"
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="auto-generated-from-english"
                  value={draft.slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    const val = e.target.value;
                    setDraft((prev) => (prev ? { ...prev, slug: val } : null));
                  }}
                />
                {(saveAttempted || slugTouched) && errors.slug && (
                  <p className={styles["adm-err"]}>{errors.slug}</p>
                )}
              </div>
            </div>

            <div className={styles["adm-group"]}>
              <button
                type="button"
                className={styles["adm-row"]}
                onClick={() => {
                  setView("preview");
                  scrollTop();
                }}
              >
                <span className={styles["adm-rt"]}>
                  <b className="norm">Preview</b>
                  <span>See it as learners will</span>
                </span>
                <ChevronIcon />
              </button>
            </div>

            <button
              type="button"
              disabled={isSaving}
              className={`${styles["adm-btn"]} ${styles["adm-btn-primary"]} ${styles["adm-save-btn"]} ${
                hasErrors ? styles.blocked : ""
              }`}
              onClick={saveDraft}
            >
              {isSaving ? "Saving..." : "Save Phrase"}
            </button>

            {!draftIsNew && (
              <div className={styles["adm-edit-extras"]}>
                <div className={styles["adm-group"]} style={{ marginTop: 22 }}>
                  <button
                    type="button"
                    disabled={isSaving}
                    className={styles["adm-row"]}
                    onClick={duplicateDraft}
                  >
                    <span className={styles["adm-rt"]}>
                      <b className={`norm ${styles["adm-tint-text"]}`}>Duplicate Phrase</b>
                    </span>
                  </button>
                </div>
                <div className={styles["adm-group"]}>
                  <button
                    type="button"
                    disabled={isSaving}
                    className={styles["adm-row"]}
                    onClick={deleteDraft}
                  >
                    <span className={styles["adm-rt"]}>
                      <b className={styles["adm-danger-text"]}>
                        {deleteArmed ? "Tap again to confirm delete" : "Delete Phrase"}
                      </b>
                    </span>
                  </button>
                </div>
              </div>
            )}
          </section>
        )}

        {/* ADMIN: PICKER */}
        {view === "picker" && (
          <section className={styles["adm-picker-wrap"]}>
            <button
              type="button"
              className={styles["adm-textbtn"]}
              onClick={() => {
                setView(pickerMode === "filter" ? "home" : "form");
                scrollTop();
              }}
            >
              <BackArrow />
              Back
            </button>
            <h2 className={styles["adm-h"]}>
              {pickerMode === "tone" ? "Tone" : "Category"}
            </h2>

            {pickerMode === "category" && (
              <div className={styles["adm-group"]} style={{ marginTop: 16 }}>
                <div className={styles["adm-field"]}>
                  <label htmlFor="newCategoryInput">New category name</label>
                  <div className={styles["adm-reply-flex"]}>
                    <input
                      id="newCategoryInput"
                      type="text"
                      placeholder="e.g. Greetings & First Contact"
                      value={newCategoryInput}
                      onChange={(e) => setNewCategoryInput(e.target.value)}
                    />
                    <button
                      type="button"
                      className={styles["adm-add-reply"]}
                      onClick={() => {
                        const val = newCategoryInput.trim();
                        if (!val) return;
                        setDraft((prev) => (prev ? { ...prev, category: val } : null));
                        setView("form");
                        scrollTop();
                      }}
                    >
                      Use
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className={styles["adm-group"]} style={{ marginTop: 16 }}>
              {pickerMode === "tone" &&
                CONVERSATION_TONES.map((t) => (
                  <button
                    key={t}
                    type="button"
                    className={styles["adm-row"]}
                    onClick={() => {
                      setDraft((prev) => (prev ? { ...prev, tone: t } : null));
                      setView("form");
                      scrollTop();
                    }}
                  >
                    <span className={styles["adm-rt"]}>
                      <b className="norm">{cap(t)}</b>
                    </span>
                    {draft?.tone === t && (
                      <span className={styles["adm-check"]}>
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.6"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M4 12.5l5 5L20 6.5" />
                        </svg>
                      </span>
                    )}
                  </button>
                ))}

              {pickerMode === "filter" && (
                <>
                  <Link href="/admin/conversations" className={styles["adm-row"]}>
                    <span className={styles["adm-rt"]}>
                      <b className="norm">All Categories</b>
                      <span>{data.length} phrases</span>
                    </span>
                    {adminCat === "__all__" && (
                      <span className={styles["adm-check"]}>
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.6"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M4 12.5l5 5L20 6.5" />
                        </svg>
                      </span>
                    )}
                  </Link>
                  {commonCount > 0 && (
                    <Link href="/admin/conversations/common" className={styles["adm-row"]}>
                      <span className={styles["adm-rt"]}>
                        <b className="norm">Common Phrases</b>
                        <span>{commonCount} phrases</span>
                      </span>
                      {adminCat === "__common__" && (
                        <span className={styles["adm-check"]}>
                          <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.6"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M4 12.5l5 5L20 6.5" />
                          </svg>
                        </span>
                      )}
                    </Link>
                  )}
                  {categories.map((c) => (
                    <Link
                      key={c}
                      href={`/admin/conversations/${categoryToSlug(c)}`}
                      className={styles["adm-row"]}
                    >
                      <span className={styles["adm-rt"]}>
                        <b className="norm">{c}</b>
                        <span>{catCount(c)} phrases</span>
                      </span>
                      {adminCat === c && (
                        <span className={styles["adm-check"]}>
                          <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.6"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M4 12.5l5 5L20 6.5" />
                          </svg>
                        </span>
                      )}
                    </Link>
                  ))}
                </>
              )}

              {pickerMode === "category" &&
                (categories.length > 0 ? (
                  categories.map((c) => (
                    <button
                      key={c}
                      type="button"
                      className={styles["adm-row"]}
                      onClick={() => {
                        setDraft((prev) => (prev ? { ...prev, category: c } : null));
                        setView("form");
                        scrollTop();
                      }}
                    >
                      <span className={styles["adm-rt"]}>
                        <b className="norm">{c}</b>
                        <span>{catCount(c)} phrases</span>
                      </span>
                      {draft?.category === c && (
                        <span className={styles["adm-check"]}>
                          <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.6"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M4 12.5l5 5L20 6.5" />
                          </svg>
                        </span>
                      )}
                    </button>
                  ))
                ) : (
                  <div className={styles["adm-text-row"]} style={{ color: "var(--adm-label-2)" }}>
                    No existing categories yet. Enter a new category name above.
                  </div>
                ))}
            </div>
          </section>
        )}

        {/* ADMIN: PREVIEW */}
        {view === "preview" && draft && (
          <section>
            <button
              type="button"
              className={styles["adm-textbtn"]}
              onClick={() => {
                setView("form");
                scrollTop();
              }}
            >
              <BackArrow />
              Back
            </button>

            <div className={styles["adm-preview-root"]} style={{ marginTop: 12 }}>
              <div className={styles["adm-group"]}>
                <div className={styles["adm-phrase-pad"]}>
                  <h2 className={styles["adm-phrase-en"]}>
                    {draft.english.trim() || "—"}
                  </h2>
                  <p className={`${styles["adm-phrase-bn"]} ${styles["adm-bn"]}`}>
                    {draft.bangla.trim() || "—"}
                  </p>
                  <p className={`${styles["adm-phrase-pron"]} ${styles["adm-bn"]}`}>
                    {draft.pronunciation.trim() || "—"}
                  </p>
                  <button
                    type="button"
                    className={`${styles["adm-btn"]} ${styles["adm-btn-primary"]} ${styles["adm-preview-listen"]}`}
                    onClick={() => {
                      if (draft.english.trim()) speak(draft.english.trim());
                    }}
                  >
                    <SpeakerIcon /> Listen
                  </button>
                </div>
              </div>

              <div className={styles["adm-d-block"]}>
                <div
                  className={`${styles["adm-section-h"]} ${styles["adm-bn-h"]} ${styles["adm-bn"]}`}
                >
                  আপনি জবাবে বলতে পারেন
                </div>
                <div className={styles["adm-group"]}>
                  {draft.replies.map((r) => r.trim()).filter(Boolean).length > 0 ? (
                    draft.replies
                      .map((r) => r.trim())
                      .filter(Boolean)
                      .map((r, i) => (
                        <div key={i} className={styles["adm-reply-row"]}>
                          <span className={styles["adm-reply-rt"]}>{r}</span>
                          <button
                            type="button"
                            className={styles["adm-spk"]}
                            aria-label="Listen"
                            onClick={() => speak(r)}
                          >
                            <SpeakerIcon />
                          </button>
                        </div>
                      ))
                  ) : (
                    <div
                      className={styles["adm-text-row"]}
                      style={{ color: "var(--adm-label-2)" }}
                    >
                      No replies yet
                    </div>
                  )}
                </div>
              </div>

              <div className={styles["adm-d-block"]}>
                <div
                  className={`${styles["adm-section-h"]} ${styles["adm-bn-h"]} ${styles["adm-bn"]}`}
                >
                  কখন ব্যবহার করবেন
                </div>
                <div className={styles["adm-group"]}>
                  <div className={`${styles["adm-text-row"]} ${styles["adm-bn"]}`}>
                    {draft.usageNote.trim() || "—"}
                  </div>
                </div>
              </div>

              <div className={styles["adm-d-block"]}>
                <div
                  className={`${styles["adm-section-h"]} ${styles["adm-bn-h"]} ${styles["adm-bn"]}`}
                >
                  কখন এড়িয়ে চলবেন
                </div>
                <div className={styles["adm-group"]}>
                  <div className={`${styles["adm-text-row"]} ${styles["adm-bn"]}`}>
                    {draft.avoidNote.trim() || "—"}
                  </div>
                </div>
              </div>

              <p className={styles["adm-meta-line"]}>
                {draft.level} · {draft.tone} · {draft.category || "—"}
              </p>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
