"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

// Category Icons (matching prototype exact SVGs)
function CatIcon({ id }: { id: string }) {
  if (id === "tenses") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" className="size-5">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3.5 2" />
      </svg>
    );
  }
  if (id === "questions") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-5">
        <path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5c-1.5 0-3-.4-4.2-1.1L3 20l1.1-5.3A8.5 8.5 0 1 1 21 11.5z" />
        <path d="M9.4 9.2a2.7 2.7 0 0 1 5.3.6c0 1.7-2.6 2.1-2.6 3.6" />
      </svg>
    );
  }
  if (id === "modals") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round" className="size-5">
        <path d="M12 3l1.9 4.6L18.5 9l-4.6 1.4L12 15l-1.9-4.6L5.5 9l4.6-1.4L12 3z" />
        <path d="M18.5 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8.8-2z" />
      </svg>
    );
  }
  if (id === "structure") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" className="size-5">
        <path d="M4 6h16M4 12h10M4 18h13" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-5">
      <path d="M6 3v6a3 3 0 0 0 3 3h9" />
      <path d="M14 8l4 4-4 4" />
    </svg>
  );
}

const CHEV_ICON = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="size-[17px] text-[#AEAEB2] dark:text-[#636366]">
    <path d="M9 5l7 7-7 7" />
  </svg>
);

const SEARCH_ICON = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="size-[17px] text-[#AEAEB2] dark:text-[#636366]">
    <circle cx="11" cy="11" r="7" />
    <path d="M20 20l-3.5-3.5" />
  </svg>
);

interface AdminCategory {
  id: number;
  slug: string;
  name: string;
  nameBn: string;
  color: string;
  desc: string;
  topics: string;
  icon: string;
  order: number;
  isPublished: boolean;
  _count?: { lessons: number };
}

interface AdminLesson {
  id: number;
  slug: string;
  categoryId: number;
  title: string;
  titleBn: string;
  level: string;
  mins: number;
  order: number;
  isPublished: boolean;
  whenUse?: any[];
  patterns?: any[];
  speaking?: any[];
  mistakes?: any[];
  quiz?: any[];
  category?: {
    id: number;
    slug: string;
    name: string;
    nameBn: string;
    color: string;
  };
}

export default function AdminGrammarPage() {
  const [currentView, setCurrentView] = useState<"overview" | "categories" | "lessons" | "quizzes" | "settings" | "editor">("overview");
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [lessons, setLessons] = useState<AdminLesson[]>([]);
  const [loading, setLoading] = useState(true);

  // Filtering & Search
  const [filterCat, setFilterCat] = useState<string>("all");
  const [searchQ, setSearchQ] = useState("");

  // Editor State
  const [editingId, setEditingId] = useState<number | "new" | null>(null);
  const [editorTab, setEditorTab] = useState<"when" | "patterns" | "speaking" | "mistakes" | "quiz">("when");
  const [saving, setSaving] = useState(false);

  // Form Fields
  const [fTitle, setFTitle] = useState("");
  const [fBn, setFBn] = useState("");
  const [fCatId, setFCatId] = useState<number>(1);
  const [fLevel, setFLevel] = useState("A1");
  const [fMins, setFMins] = useState(4);
  const [fStatus, setFStatus] = useState("Published");
  const [fWhen, setFWhen] = useState("");
  const [fPatterns, setFPatterns] = useState("");
  const [fSpeaking, setFSpeaking] = useState("");
  const [fMistakes, setFMistakes] = useState("");
  const [fQuiz, setFQuiz] = useState<Array<{ s: string; q: string; opts: string[]; a: number; why: string }>>([]);

  // Preview Sheet
  const [previewLesson, setPreviewLesson] = useState<AdminLesson | null>(null);

  // Load Data
  const loadData = async () => {
    try {
      setLoading(true);
      const [catsRes, lessonsRes] = await Promise.all([
        fetch("/api/v1/grammar/admin/categories"),
        fetch("/api/v1/grammar/admin/lessons?limit=100"),
      ]);
      const catsData = await catsRes.json();
      const lessonsData = await lessonsRes.json();

      if (catsData.success) {
        setCategories(catsData.data || []);
      }
      if (lessonsData.success) {
        setLessons(lessonsData.lessons || []);
      }
    } catch {
      toast.error("Failed to load grammar data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const catById = (cid: number | string) => {
    return categories.find((c) => c.id === Number(cid) || c.slug === cid) || categories[0] || {
      id: 1,
      slug: "tenses",
      name: "Core Tenses",
      nameBn: "মূল Tense সমূহ",
      color: "#F26419",
      desc: "",
      topics: "",
      icon: "",
      order: 1,
      isPublished: true,
    };
  };

  const lessonsInCat = (cid: number | string) => {
    return lessons.filter((l) => l.categoryId === Number(cid) || l.category?.slug === cid);
  };

  // Filtered Lessons
  const filteredLessons = useMemo(() => {
    return lessons.filter((l) => {
      const matchCat = filterCat === "all" || l.category?.slug === filterCat || l.categoryId === Number(filterCat);
      const q = searchQ.trim().toLowerCase();
      const matchSearch = !q || (l.title + " " + l.titleBn + " " + (l.category?.name || "")).toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [lessons, filterCat, searchQ]);

  // Open Editor
  const openEditor = (id: number | "new", initialTab: typeof editorTab = "when") => {
    setEditorTab(initialTab);
    if (id === "new") {
      setEditingId("new");
      setFTitle("");
      setFBn("");
      setFCatId(categories[0]?.id || 1);
      setFLevel("A1");
      setFMins(4);
      setFStatus("Published");
      setFWhen("Habits & routines — I wake up at 6 every day.\nFacts that are always true — The sun rises in the east.");
      setFPatterns("Positive: Subject + verb (+ s / es for he, she, it) — She works in Dhaka.\nNegative: Subject + don't / doesn't + verb — He doesn't work here.\nQuestion: Do / Does + subject + verb? — Do you speak English?");
      setFSpeaking("I usually ___ . — I usually drink tea in the morning.\nShe ___ every day. — She practices English every day.\nDo you ___ ? — Do you live in Dhaka?");
      setFMistakes("She go to school. → She goes to school. (He / She / It-এর পর verb-এর শেষে s/es বসে)\nDoes he goes home? → Does he go home? (Does থাকলে base form বসে)");
      setFQuiz([
        { s: "At the office", q: "Rahim is a teacher. Every morning he ___ to school at 8.", opts: ["goes", "go", "going", "went"], a: 0, why: "Routine with he takes verb+s." },
        { s: "Choose the correct sentence", q: "Which sentence is correct?", opts: ["She doesn't like coffee.", "She don't likes coffee.", "She not like coffee.", "She doesn't likes coffee."], a: 0, why: "With doesn't, use base verb." },
        { s: "Talking to a friend", q: "___ your father work in a bank?", opts: ["Does", "Do", "Is", "Are"], a: 0, why: "Your father is he — questions start with Does." },
      ]);
      setCurrentView("editor");
      window.scrollTo(0, 0);
      return;
    }

    const l = lessons.find((x) => x.id === id);
    if (!l) return;

    setEditingId(l.id);
    setFTitle(l.title);
    setFBn(l.titleBn);
    setFCatId(l.categoryId);
    setFLevel(l.level);
    setFMins(l.mins);
    setFStatus(l.isPublished ? "Published" : "Draft");

    // Convert structured whenUse array to text lines
    if (Array.isArray(l.whenUse) && l.whenUse.length > 0) {
      setFWhen(l.whenUse.map((u: any) => `${u.t}${u.b ? " — " + u.b : ""}${u.e ? " — " + u.e : ""}`).join("\n"));
    } else {
      setFWhen("");
    }

    // Convert patterns to text lines
    if (Array.isArray(l.patterns) && l.patterns.length > 0) {
      setFPatterns(l.patterns.map((p: any) => `${p.label ? p.label + ": " : ""}${p.f || ""}${p.e ? " — " + p.e : ""}${p.b ? " — " + p.b : ""}`).join("\n"));
    } else {
      setFPatterns("");
    }

    // Convert speaking to text lines
    if (Array.isArray(l.speaking) && l.speaking.length > 0) {
      setFSpeaking(l.speaking.map((s: any) => `${s.f || ""}${s.e ? " — " + s.e : ""}${s.m ? " — " + s.m : ""}`).join("\n"));
    } else {
      setFSpeaking("");
    }

    // Convert mistakes to text lines
    if (Array.isArray(l.mistakes) && l.mistakes.length > 0) {
      setFMistakes(l.mistakes.map((m: any) => `${m.w || ""} → ${m.r || ""}${m.n ? " (" + m.n + ")" : ""}`).join("\n"));
    } else {
      setFMistakes("");
    }

    // Quiz array
    if (Array.isArray(l.quiz) && l.quiz.length > 0) {
      setFQuiz(
        l.quiz.map((q: any) => ({
          s: q.s || "Situation",
          q: q.q || "",
          opts: Array.isArray(q.o) ? [...q.o] : ["A", "B", "C", "D"],
          a: q.a ?? 0,
          why: q.why || "",
        }))
      );
    } else {
      setFQuiz([
        { s: "Quiz Question", q: "Question text...", opts: ["Option A", "Option B", "Option C", "Option D"], a: 0, why: "Explanation..." },
      ]);
    }

    setCurrentView("editor");
    window.scrollTo(0, 0);
  };

  // Save Lesson Handler
  const handleSaveLesson = async () => {
    if (!fTitle.trim() || !fBn.trim()) {
      toast.error("Please provide both English title and Bangla subtitle.");
      return;
    }

    setSaving(true);
    try {
      // Parse whenUse lines into structured array
      const whenUseArray = fWhen
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const parts = line.split("—").map((p) => p.trim());
          return {
            t: parts[0] || line,
            b: parts[1] || "",
            e: parts[2] || parts[1] || "",
          };
        });

      // Parse patterns lines into structured array
      const patternsArray = fPatterns
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const colonIdx = line.indexOf(":");
          let label = "Pattern";
          let rest = line;
          if (colonIdx > 0 && colonIdx < 25) {
            label = line.substring(0, colonIdx).trim();
            rest = line.substring(colonIdx + 1).trim();
          }
          const parts = rest.split("—").map((p) => p.trim());
          return {
            label,
            f: parts[0] || rest,
            e: parts[1] || "",
            b: parts[2] || "",
          };
        });

      // Parse speaking lines into structured array
      const speakingArray = fSpeaking
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const parts = line.split("—").map((p) => p.trim());
          return {
            f: parts[0] || line,
            e: parts[1] || "",
            m: parts[2] || parts[1] || "",
          };
        });

      // Parse mistakes lines into structured array
      const mistakesArray = fMistakes
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const arrowIdx = line.indexOf("→");
          if (arrowIdx > -1) {
            const wrong = line.substring(0, arrowIdx).trim();
            let rightPart = line.substring(arrowIdx + 1).trim();
            let note = "";
            const parenStart = rightPart.indexOf("(");
            const parenEnd = rightPart.lastIndexOf(")");
            if (parenStart > -1 && parenEnd > parenStart) {
              note = rightPart.substring(parenStart + 1, parenEnd).trim();
              rightPart = rightPart.substring(0, parenStart).trim();
            }
            return { w: wrong, r: rightPart, n: note };
          }
          return { w: line, r: line, n: "" };
        });

      // Slug generation if new
      const genSlug =
        editingId === "new"
          ? fTitle.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
          : lessons.find((l) => l.id === editingId)?.slug || fTitle.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-");

      const payload = {
        title: fTitle.trim(),
        titleBn: fBn.trim(),
        slug: genSlug,
        categoryId: fCatId,
        level: fLevel,
        mins: Number(fMins) || 4,
        isPublished: fStatus === "Published",
        whenUse: whenUseArray,
        patterns: patternsArray,
        speaking: speakingArray,
        mistakes: mistakesArray,
        quiz: fQuiz.map((q) => ({
          s: q.s,
          q: q.q,
          o: q.opts,
          a: q.a,
          why: q.why,
        })),
      };

      const url =
        editingId === "new"
          ? "/api/v1/grammar/admin/lessons"
          : `/api/v1/grammar/admin/lessons/${editingId}`;
      const method = editingId === "new" ? "POST" : "PATCH";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (data.success) {
        toast.success(`Saved — “${fTitle}” updated in the database.`);
        await loadData();
        setCurrentView("lessons");
      } else {
        toast.error(data.message || "Failed to save lesson");
      }
    } catch {
      toast.error("Error saving lesson");
    } finally {
      setSaving(false);
    }
  };

  // Open Preview Sheet
  const openPreview = (lessonId: number) => {
    const l = lessons.find((x) => x.id === lessonId);
    if (!l) return;
    setPreviewLesson(l);
  };

  const LETTERS = ["A", "B", "C", "D"];

  return (
    <div className="min-h-dvh bg-[#F2F2F7] text-[#1C1C1E] transition-colors dark:bg-[#000000] dark:text-[#F2F2F7] antialiased">
      <main className="max-w-[840px] mx-auto px-5 py-7 pb-20">
        {/* In-page Navigation Segmented Pill (matching prototype) */}
        {currentView !== "editor" && (
          <nav className="flex bg-[rgba(120,120,128,0.14)] dark:bg-[rgba(120,120,128,0.24)] rounded-[12px] p-[3px] gap-[2px] mb-7 overflow-x-auto scrollbar-none">
            {[
              { id: "overview", label: "Overview" },
              { id: "categories", label: "Categories" },
              { id: "lessons", label: "Lessons" },
              { id: "quizzes", label: "Quizzes" },
              { id: "settings", label: "Settings" },
            ].map((navItem) => (
              <button
                key={navItem.id}
                onClick={() => setCurrentView(navItem.id as any)}
                className={cn(
                  "flex-1 px-2.5 py-2 rounded-[9px] text-[14px] font-medium whitespace-nowrap min-h-[38px] transition-all",
                  currentView === navItem.id
                    ? "bg-white text-[#1C1C1E] font-semibold shadow-[0_1px_4px_rgba(0,0,0,0.10)] dark:bg-[#1C1C1E] dark:text-[#F2F2F7]"
                    : "text-[#6E6E73] hover:text-[#1C1C1E] dark:text-[#98989F] dark:hover:text-[#F2F2F7]"
                )}
              >
                {navItem.label}
              </button>
            ))}
          </nav>
        )}

        {/* ============================================================== */}
        {/* VIEW 1: OVERVIEW */}
        {/* ============================================================== */}
        {currentView === "overview" && (
          <section className="space-y-6 animate-in fade-in duration-200">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-[30px] font-bold tracking-[-0.03em] leading-[1.15]">Grammar</h2>
                <p className="mt-1.5 text-[15px] text-[#6E6E73] dark:text-[#98989F] max-w-[56ch]">
                  “Learn what matters” — 5 categories, 18 short practical lessons. Everything here matches the learner app exactly.
                </p>
              </div>
              <button
                onClick={() => openEditor("new")}
                className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-[18px] py-[9px] rounded-full text-[15px] font-semibold bg-[#F26419] text-white active:bg-[#D14E0E] dark:bg-[#FF7A33] dark:active:bg-[#FF9A5C] transition-all"
              >
                + New Lesson
              </button>
            </div>

            {/* 4 Stats Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-white dark:bg-[#1C1C1E] rounded-[14px] p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
                <div className="text-[13px] text-[#6E6E73] dark:text-[#98989F] font-medium">Categories</div>
                <div className="text-[30px] font-bold tracking-[-0.03em] leading-none my-1.5 tabular-nums">
                  {categories.length || 5}
                </div>
                <div className="text-[13px] text-[#6E6E73] dark:text-[#98989F]">All published</div>
              </div>
              <div className="bg-white dark:bg-[#1C1C1E] rounded-[14px] p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
                <div className="text-[13px] text-[#6E6E73] dark:text-[#98989F] font-medium">Lessons</div>
                <div className="text-[30px] font-bold tracking-[-0.03em] leading-none my-1.5 tabular-nums">
                  {lessons.length || 18}
                </div>
                <div className="text-[13px] text-[#6E6E73] dark:text-[#98989F]">A1 – B1 · No C2</div>
              </div>
              <div className="bg-white dark:bg-[#1C1C1E] rounded-[14px] p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
                <div className="text-[13px] text-[#6E6E73] dark:text-[#98989F] font-medium">Quiz questions</div>
                <div className="text-[30px] font-bold tracking-[-0.03em] leading-none my-1.5 tabular-nums">
                  {(lessons.length || 18) * 3}
                </div>
                <div className="text-[13px] text-[#6E6E73] dark:text-[#98989F]">3 per lesson · 20s each</div>
              </div>
              <div className="bg-white dark:bg-[#1C1C1E] rounded-[14px] p-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
                <div className="text-[13px] text-[#6E6E73] dark:text-[#98989F] font-medium">Sections</div>
                <div className="text-[30px] font-bold tracking-[-0.03em] leading-none my-1.5 tabular-nums">5</div>
                <div className="text-[13px] text-[#6E6E73] dark:text-[#98989F]">Per lesson, every time</div>
              </div>
            </div>

            {/* Categories List in Overview */}
            <div>
              <div className="flex items-baseline justify-between text-[13px] uppercase tracking-[0.04em] text-[#6E6E73] dark:text-[#98989F] mb-2 px-1">
                <span>Categories</span>
                <button
                  onClick={() => setCurrentView("categories")}
                  className="text-[14px] text-[#F26419] dark:text-[#FF7A33] font-medium normal-case tracking-normal hover:underline"
                >
                  See all
                </button>
              </div>

              <div className="bg-white dark:bg-[#1C1C1E] rounded-[14px] overflow-hidden shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
                {categories.map((c, i) => {
                  const ls = lessonsInCat(c.id);
                  return (
                    <button
                      key={c.id}
                      onClick={() => {
                        setFilterCat(c.slug);
                        setCurrentView("lessons");
                      }}
                      className={cn(
                        "relative flex items-center gap-3 px-4 py-3 min-h-[60px] w-full text-left transition-colors hover:bg-[rgba(120,120,128,0.06)] active:bg-[rgba(120,120,128,0.12)]",
                        i > 0 && "before:absolute before:top-0 before:left-16 before:right-0 before:h-[0.5px] before:bg-[rgba(60,60,67,0.12)] dark:before:bg-[rgba(235,235,245,0.14)]"
                      )}
                    >
                      <span
                        className="size-9 rounded-[9px] flex items-center justify-center text-white shrink-0 shadow-xs"
                        style={{ backgroundColor: c.color }}
                      >
                        <CatIcon id={c.slug} />
                      </span>
                      <span className="flex-1 min-w-0">
                        <b className="block text-[15.5px] font-semibold leading-[1.3] truncate">{c.name}</b>
                        <span className="block font-['Hind_Siliguri'] text-[13.5px] text-[#6E6E73] dark:text-[#98989F] truncate">
                          {c.nameBn} · {ls.map((l) => l.title).join(" · ")}
                        </span>
                      </span>
                      <span className="text-[14px] text-[#6E6E73] dark:text-[#98989F] whitespace-nowrap tabular-nums font-normal mr-1">
                        {ls.length} lessons
                      </span>
                      <span className="shrink-0">{CHEV_ICON}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Lessons in Order */}
            <div>
              <div className="flex items-baseline justify-between text-[13px] uppercase tracking-[0.04em] text-[#6E6E73] dark:text-[#98989F] mb-2 px-1">
                <span>Lessons in order</span>
                <button
                  onClick={() => setCurrentView("lessons")}
                  className="text-[14px] text-[#F26419] dark:text-[#FF7A33] font-medium normal-case tracking-normal hover:underline"
                >
                  Manage lessons
                </button>
              </div>

              <div className="bg-white dark:bg-[#1C1C1E] rounded-[14px] overflow-hidden shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
                {lessons.slice(0, 6).map((l, idx) => (
                  <button
                    key={l.id}
                    onClick={() => openEditor(l.id)}
                    className={cn(
                      "relative flex items-center gap-3 px-4 py-3 min-h-[60px] w-full text-left transition-colors hover:bg-[rgba(120,120,128,0.06)] active:bg-[rgba(120,120,128,0.12)]",
                      idx > 0 && "before:absolute before:top-0 before:left-16 before:right-0 before:h-[0.5px] before:bg-[rgba(60,60,67,0.12)] dark:before:bg-[rgba(235,235,245,0.14)]"
                    )}
                  >
                    <span className="size-[30px] rounded-full bg-[rgba(120,120,128,0.12)] dark:bg-[rgba(120,120,128,0.24)] flex items-center justify-center text-[13px] font-semibold text-[#6E6E73] dark:text-[#98989F] shrink-0 tabular-nums">
                      {idx + 1}
                    </span>
                    <span className="flex-1 min-w-0">
                      <b className="block text-[15.5px] font-semibold leading-[1.3] truncate">{l.title}</b>
                      <span className="block font-['Hind_Siliguri'] text-[13.5px] text-[#6E6E73] dark:text-[#98989F] truncate">
                        {l.titleBn} · {l.mins} min
                      </span>
                    </span>
                    <span className="inline-flex items-center px-[9px] py-[2px] rounded-full text-[12.5px] font-semibold bg-[rgba(120,120,128,0.12)] text-[#6E6E73] dark:bg-[rgba(120,120,128,0.24)] dark:text-[#98989F] mr-1">
                      {l.level}
                    </span>
                    <span className="shrink-0">{CHEV_ICON}</span>
                  </button>
                ))}
              </div>
            </div>

            <p className="text-[13.5px] text-[#6E6E73] dark:text-[#98989F] leading-[1.55] text-center pt-2">
              All changes made in this admin panel save directly to your live database.
            </p>
          </section>
        )}

        {/* ============================================================== */}
        {/* VIEW 2: CATEGORIES */}
        {/* ============================================================== */}
        {currentView === "categories" && (
          <section className="space-y-6 animate-in fade-in duration-200">
            <div className="pagehead">
              <h2 className="text-[30px] font-bold tracking-[-0.03em] leading-[1.15]">Categories</h2>
              <p className="mt-1 text-[15px] font-['Hind_Siliguri'] text-[#6E6E73] dark:text-[#98989F]">
                ৫টি মূল ক্যাটাগরি — প্রতিটিতে তার লেসনগুলো।
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {categories.map((c) => {
                const ls = lessonsInCat(c.id);
                const totalMins = ls.reduce((acc, curr) => acc + (curr.mins || 0), 0);

                return (
                  <button
                    key={c.id}
                    onClick={() => {
                      setFilterCat(c.slug);
                      setCurrentView("lessons");
                    }}
                    className="bg-white dark:bg-[#1C1C1E] rounded-[14px] p-4.5 text-left w-full shadow-[0_1px_2px_rgba(16,24,40,0.04)] hover:shadow-md transition-all active:scale-[0.99] border border-transparent hover:border-[#F26419]/30"
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className="size-[42px] rounded-[11px] flex items-center justify-center text-white shrink-0 shadow-xs"
                        style={{ backgroundColor: c.color }}
                      >
                        <CatIcon id={c.slug} />
                      </span>
                      <div className="flex-1 min-w-0">
                        <h3 className="text-[17px] font-bold tracking-[-0.01em] leading-[1.25] text-foreground truncate">
                          {c.name}
                        </h3>
                        <span className="font-['Hind_Siliguri'] text-[13.5px] text-[#6E6E73] dark:text-[#98989F] block truncate">
                          {c.nameBn}
                        </span>
                      </div>
                    </div>

                    <p className="mt-2 text-[14px] text-[#6E6E73] dark:text-[#98989F] leading-[1.55] line-clamp-2">
                      {c.desc}
                    </p>

                    <div className="flex items-center gap-2 flex-wrap mt-3.5 pt-1">
                      <span className="inline-flex items-center px-[9px] py-[2px] rounded-full text-[12.5px] font-semibold bg-[rgba(242,100,25,0.10)] text-[#F26419] dark:bg-[rgba(255,122,51,0.16)] dark:text-[#FF7A33]">
                        {ls.length} lessons
                      </span>
                      <span className="inline-flex items-center px-[9px] py-[2px] rounded-full text-[12.5px] font-semibold bg-[#E6F4EA] text-[#248A3D] dark:bg-[#10381F] dark:text-[#248A3D]">
                        Published
                      </span>
                      <span className="text-[13px] text-[#6E6E73] dark:text-[#98989F] ml-auto tabular-nums">
                        {totalMins} min total
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* ============================================================== */}
        {/* VIEW 3: LESSONS */}
        {/* ============================================================== */}
        {currentView === "lessons" && (
          <section className="space-y-4 animate-in fade-in duration-200">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-[30px] font-bold tracking-[-0.03em] leading-[1.15]">Lessons</h2>
                <p className="mt-1 text-[15px] text-[#6E6E73] dark:text-[#98989F]">
                  18 lessons in learning order. Filter by category, then Edit or Preview any lesson.
                </p>
              </div>
              <button
                onClick={() => openEditor("new")}
                className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-[18px] py-[9px] rounded-full text-[15px] font-semibold bg-[#F26419] text-white active:bg-[#D14E0E] dark:bg-[#FF7A33] dark:active:bg-[#FF9A5C] transition-all"
              >
                + New Lesson
              </button>
            </div>

            {/* Search Bar */}
            <div className="flex items-center gap-2 bg-white dark:bg-[#1C1C1E] rounded-[12px] px-3.5 h-[44px] shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
              {SEARCH_ICON}
              <input
                type="search"
                value={searchQ}
                onChange={(e) => setSearchQ(e.target.value)}
                placeholder="Search lessons…"
                className="w-full bg-transparent border-0 outline-none text-[15px] placeholder:text-[#AEAEB2] dark:placeholder:text-[#636366]"
              />
              {searchQ && (
                <button onClick={() => setSearchQ("")} className="text-xs text-[#AEAEB2] hover:text-foreground">
                  ✕
                </button>
              )}
            </div>

            {/* Category Segmented Filter Pills */}
            <div className="flex bg-[rgba(120,120,128,0.14)] dark:bg-[rgba(120,120,128,0.24)] rounded-[11px] p-[3px] gap-[2px] overflow-x-auto scrollbar-none">
              <button
                onClick={() => setFilterCat("all")}
                className={cn(
                  "px-3 py-1.5 rounded-[8px] text-[13.5px] font-medium whitespace-nowrap min-h-[34px] transition-all",
                  filterCat === "all"
                    ? "bg-white text-[#1C1C1E] font-semibold shadow-[0_1px_4px_rgba(0,0,0,0.08)] dark:bg-[#1C1C1E] dark:text-[#F2F2F7]"
                    : "text-[#6E6E73] dark:text-[#98989F]"
                )}
              >
                All · {lessons.length}
              </button>
              {categories.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setFilterCat(c.slug)}
                  className={cn(
                    "px-3 py-1.5 rounded-[8px] text-[13.5px] font-medium whitespace-nowrap min-h-[34px] transition-all",
                    filterCat === c.slug
                      ? "bg-white text-[#1C1C1E] font-semibold shadow-[0_1px_4px_rgba(0,0,0,0.08)] dark:bg-[#1C1C1E] dark:text-[#F2F2F7]"
                      : "text-[#6E6E73] dark:text-[#98989F]"
                  )}
                >
                  {c.name} · {lessonsInCat(c.id).length}
                </button>
              ))}
            </div>

            {/* Lessons Group List */}
            {filteredLessons.length > 0 ? (
              <div className="bg-white dark:bg-[#1C1C1E] rounded-[14px] overflow-hidden shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
                {filteredLessons.map((l, idx) => (
                  <div
                    key={l.id}
                    className={cn(
                      "relative flex items-center gap-3 px-4 py-3 min-h-[60px] w-full text-left transition-colors hover:bg-[rgba(120,120,128,0.04)]",
                      idx > 0 && "before:absolute before:top-0 before:left-16 before:right-0 before:h-[0.5px] before:bg-[rgba(60,60,67,0.12)] dark:before:bg-[rgba(235,235,245,0.14)]"
                    )}
                  >
                    <span className="size-[30px] rounded-full bg-[rgba(120,120,128,0.12)] dark:bg-[rgba(120,120,128,0.24)] flex items-center justify-center text-[13px] font-semibold text-[#6E6E73] dark:text-[#98989F] shrink-0 tabular-nums">
                      {idx + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <b className="block text-[15.5px] font-semibold leading-[1.3] truncate">{l.title}</b>
                      <span className="block font-['Hind_Siliguri'] text-[13.5px] text-[#6E6E73] dark:text-[#98989F] truncate">
                        {l.titleBn} · {catById(l.categoryId).name} · {l.level} · {l.mins} min · {l.isPublished ? "Published" : "Draft"}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => openPreview(l.id)}
                        className="min-h-[36px] px-2.5 py-1.5 rounded-[8px] text-[13.5px] font-medium text-[#6E6E73] hover:text-foreground hover:bg-[rgba(120,120,128,0.12)] transition-colors"
                      >
                        Preview
                      </button>
                      <button
                        onClick={() => openEditor(l.id)}
                        className="min-h-[36px] px-2.5 py-1.5 rounded-[8px] text-[13.5px] font-medium text-[#F26419] dark:text-[#FF7A33] hover:bg-[rgba(242,100,25,0.10)] transition-colors"
                      >
                        Edit
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-9 text-center text-[#6E6E73] dark:text-[#98989F] text-[14.5px] bg-white dark:bg-[#1C1C1E] rounded-[14px]">
                No lessons match your search.
              </div>
            )}
          </section>
        )}

        {/* ============================================================== */}
        {/* VIEW 4: QUIZZES */}
        {/* ============================================================== */}
        {currentView === "quizzes" && (
          <section className="space-y-4 animate-in fade-in duration-200">
            <div className="pagehead">
              <h2 className="text-[30px] font-bold tracking-[-0.03em] leading-[1.15]">Quizzes</h2>
              <p className="mt-1 text-[15px] text-[#6E6E73] dark:text-[#98989F]">
                Every lesson has one 3-question quiz. Passing is 2 of 3. Tap a lesson to edit its questions.
              </p>
            </div>

            <div className="bg-white dark:bg-[#1C1C1E] rounded-[14px] overflow-hidden shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
              {lessons.map((l, idx) => (
                <button
                  key={l.id}
                  onClick={() => openEditor(l.id, "quiz")}
                  className={cn(
                    "relative flex items-center gap-3 px-4 py-3 min-h-[60px] w-full text-left transition-colors hover:bg-[rgba(120,120,128,0.06)] active:bg-[rgba(120,120,128,0.12)]",
                    idx > 0 && "before:absolute before:top-0 before:left-16 before:right-0 before:h-[0.5px] before:bg-[rgba(60,60,67,0.12)] dark:before:bg-[rgba(235,235,245,0.14)]"
                  )}
                >
                  <span className="size-[30px] rounded-full bg-[rgba(120,120,128,0.12)] dark:bg-[rgba(120,120,128,0.24)] flex items-center justify-center text-[13px] font-semibold text-[#6E6E73] dark:text-[#98989F] shrink-0 tabular-nums">
                    {idx + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <b className="block text-[15.5px] font-semibold leading-[1.3] truncate">{l.title} — Quiz</b>
                    <span className="block text-[13.5px] text-[#6E6E73] dark:text-[#98989F] truncate">
                      3 questions · 20s each · Pass 2 of 3
                    </span>
                  </div>
                  <span className="inline-flex items-center px-[9px] py-[2px] rounded-full text-[12.5px] font-semibold bg-[rgba(120,120,128,0.12)] text-[#6E6E73] dark:bg-[rgba(120,120,128,0.24)] dark:text-[#98989F] mr-1">
                    {l.level}
                  </span>
                  <span className="shrink-0">{CHEV_ICON}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* ============================================================== */}
        {/* VIEW 5: SETTINGS */}
        {/* ============================================================== */}
        {currentView === "settings" && (
          <section className="space-y-4 animate-in fade-in duration-200">
            <div className="pagehead">
              <h2 className="text-[30px] font-bold tracking-[-0.03em] leading-[1.15]">Settings</h2>
              <p className="mt-1 text-[15px] text-[#6E6E73] dark:text-[#98989F]">
                Grammar section rules, taken from the brief.
              </p>
            </div>

            <div className="bg-white dark:bg-[#1C1C1E] rounded-[14px] p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] space-y-4 divide-y divide-[rgba(60,60,67,0.12)] dark:divide-[rgba(235,235,245,0.14)]">
              <div className="flex items-center justify-between gap-3 pt-1">
                <div>
                  <b className="text-[15px] font-semibold block">Levels A1 – C1 only</b>
                  <span className="text-[13.5px] text-[#6E6E73] dark:text-[#98989F]">No C2 content in Zero English</span>
                </div>
                <span className="inline-flex items-center px-[9px] py-[2px] rounded-full text-[12.5px] font-semibold bg-[#E6F4EA] text-[#248A3D] dark:bg-[#10381F] dark:text-[#248A3D]">
                  On
                </span>
              </div>

              <div className="flex items-center justify-between gap-3 pt-4">
                <div>
                  <b className="text-[15px] font-semibold block">Quiz timer</b>
                  <span className="text-[13.5px] text-[#6E6E73] dark:text-[#98989F]">20 seconds per question</span>
                </div>
                <span className="text-[14px] text-[#6E6E73] dark:text-[#98989F] tabular-nums font-semibold">20s</span>
              </div>

              <div className="flex items-center justify-between gap-3 pt-4">
                <div>
                  <b className="text-[15px] font-semibold block">Pass mark</b>
                  <span className="text-[13.5px] text-[#6E6E73] dark:text-[#98989F]">Lesson quiz — 2 of 3 to complete a lesson</span>
                </div>
                <span className="text-[14px] text-[#6E6E73] dark:text-[#98989F] tabular-nums font-semibold">2 / 3</span>
              </div>

              <div className="flex items-center justify-between gap-3 pt-4">
                <div>
                  <b className="text-[15px] font-semibold block">Lesson structure</b>
                  <span className="text-[13.5px] text-[#6E6E73] dark:text-[#98989F]">When to Use · Patterns · Speaking · Mistakes · Practice</span>
                </div>
                <span className="text-[14px] text-[#6E6E73] dark:text-[#98989F] tabular-nums font-semibold">5 sections</span>
              </div>

              <div className="flex items-center justify-between gap-3 pt-4">
                <div>
                  <b className="text-[15px] font-semibold block">Language</b>
                  <span className="text-[13.5px] text-[#6E6E73] dark:text-[#98989F]">Bangla-first explanations, English examples</span>
                </div>
                <span className="text-[14px] text-[#6E6E73] dark:text-[#98989F] tabular-nums font-semibold">BN + EN</span>
              </div>
            </div>
          </section>
        )}

        {/* ============================================================== */}
        {/* VIEW 6: EDITOR (MATCHING PROTOTYPE EXACT FORM STRUCTURE) */}
        {/* ============================================================== */}
        {currentView === "editor" && (
          <section className="space-y-4 animate-in fade-in duration-200">
            <button
              onClick={() => setCurrentView("lessons")}
              className="inline-flex items-center gap-1 text-[15px] font-medium text-[#F26419] dark:text-[#FF7A33] hover:underline"
            >
              ‹ Lessons
            </button>

            <div className="pagehead">
              <h2 className="text-[30px] font-bold tracking-[-0.03em] leading-[1.15]">
                {editingId === "new" ? "New Lesson" : `Edit — ${fTitle}`}
              </h2>
              <p className="mt-1 text-[15px] text-[#6E6E73] dark:text-[#98989F]">
                Changes save directly to your live database.
              </p>
            </div>

            {/* Lesson details formcard */}
            <div className="bg-white dark:bg-[#1C1C1E] rounded-[14px] p-[22px] shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
              <h3 className="text-[17px] font-semibold mb-1">Lesson details</h3>
              <p className="text-[14px] text-[#6E6E73] dark:text-[#98989F] mb-4.5">Title, level and where it sits in the course.</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[13px] font-semibold text-[#6E6E73] dark:text-[#98989F] mb-1.5">
                    Title (English)
                  </label>
                  <input
                    type="text"
                    value={fTitle}
                    onChange={(e) => setFTitle(e.target.value)}
                    placeholder="e.g. Present Simple"
                    className="w-full border-0 bg-[#F2F2F7] dark:bg-[#2C2C2E] rounded-[10px] px-3 py-2.5 outline-none text-[15px] min-h-[44px] focus:ring-2 focus:ring-[#F26419]"
                  />
                </div>

                <div>
                  <label className="block text-[13px] font-semibold text-[#6E6E73] dark:text-[#98989F] mb-1.5">
                    Subtitle (Bangla)
                  </label>
                  <input
                    type="text"
                    value={fBn}
                    onChange={(e) => setFBn(e.target.value)}
                    placeholder="e.g. বর্তমান সাধারণ কাল"
                    className="w-full border-0 bg-[#F2F2F7] dark:bg-[#2C2C2E] rounded-[10px] px-3 py-2.5 outline-none text-[15px] min-h-[44px] font-['Hind_Siliguri'] focus:ring-2 focus:ring-[#F26419]"
                  />
                </div>

                <div>
                  <label className="block text-[13px] font-semibold text-[#6E6E73] dark:text-[#98989F] mb-1.5">
                    Category
                  </label>
                  <select
                    value={fCatId}
                    onChange={(e) => setFCatId(Number(e.target.value))}
                    className="w-full border-0 bg-[#F2F2F7] dark:bg-[#2C2C2E] rounded-[10px] px-3 py-2.5 outline-none text-[15px] min-h-[44px] focus:ring-2 focus:ring-[#F26419]"
                  >
                    {categories.map((c) => (
                      <SelectItemOrOption key={c.id} value={c.id}>
                        {c.name} ({c.nameBn})
                      </SelectItemOrOption>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[13px] font-semibold text-[#6E6E73] dark:text-[#98989F] mb-1.5">
                    Level
                  </label>
                  <select
                    value={fLevel}
                    onChange={(e) => setFLevel(e.target.value)}
                    className="w-full border-0 bg-[#F2F2F7] dark:bg-[#2C2C2E] rounded-[10px] px-3 py-2.5 outline-none text-[15px] min-h-[44px] focus:ring-2 focus:ring-[#F26419]"
                  >
                    <option>A1</option>
                    <option>A2</option>
                    <option>B1</option>
                    <option>B2</option>
                    <option>C1</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[13px] font-semibold text-[#6E6E73] dark:text-[#98989F] mb-1.5">
                    Duration (minutes)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="30"
                    value={fMins}
                    onChange={(e) => setFMins(Number(e.target.value) || 4)}
                    className="w-full border-0 bg-[#F2F2F7] dark:bg-[#2C2C2E] rounded-[10px] px-3 py-2.5 outline-none text-[15px] min-h-[44px] focus:ring-2 focus:ring-[#F26419]"
                  />
                </div>

                <div>
                  <label className="block text-[13px] font-semibold text-[#6E6E73] dark:text-[#98989F] mb-1.5">
                    Status
                  </label>
                  <select
                    value={fStatus}
                    onChange={(e) => setFStatus(e.target.value)}
                    className="w-full border-0 bg-[#F2F2F7] dark:bg-[#2C2C2E] rounded-[10px] px-3 py-2.5 outline-none text-[15px] min-h-[44px] focus:ring-2 focus:ring-[#F26419]"
                  >
                    <option>Published</option>
                    <option>Draft</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Lesson content formcard with sub-tabs */}
            <div className="bg-white dark:bg-[#1C1C1E] rounded-[14px] p-[22px] shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
              <h3 className="text-[17px] font-semibold mb-1">Lesson content</h3>
              <p className="text-[14px] text-[#6E6E73] dark:text-[#98989F] mb-4">
                The same 5 sections learners see. One item per line.
              </p>

              {/* Sub-tabs */}
              <div className="flex gap-[2px] bg-[#F2F2F7] dark:bg-[#2C2C2E] rounded-[11px] p-[3px] mb-4.5 overflow-x-auto scrollbar-none">
                {[
                  { id: "when", label: "When to Use" },
                  { id: "patterns", label: "Patterns" },
                  { id: "speaking", label: "Speaking" },
                  { id: "mistakes", label: "Mistakes" },
                  { id: "quiz", label: `Quiz (${fQuiz.length} Qs)` },
                ].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setEditorTab(t.id as any)}
                    className={cn(
                      "flex-1 px-2.5 py-[7px] rounded-[8px] text-[13.5px] font-medium whitespace-nowrap min-h-[36px] transition-all",
                      editorTab === t.id
                        ? "bg-white text-[#1C1C1E] font-semibold shadow-[0_1px_4px_rgba(0,0,0,0.08)] dark:bg-[#1C1C1E] dark:text-[#F2F2F7]"
                        : "text-[#6E6E73] dark:text-[#98989F]"
                    )}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* Pane: When to Use */}
              {editorTab === "when" && (
                <div className="space-y-1.5">
                  <label className="block text-[13px] font-semibold text-[#6E6E73] dark:text-[#98989F]">
                    When to Use — situations (format: Topic — Bengali meaning — Example)
                  </label>
                  <textarea
                    rows={6}
                    value={fWhen}
                    onChange={(e) => setFWhen(e.target.value)}
                    placeholder="Habits & routines — প্রতিদিনের অভ্যাস ও রুটিন — I wake up at 6 every day."
                    className="w-full border-0 bg-[#F2F2F7] dark:bg-[#2C2C2E] rounded-[10px] p-3 outline-none text-[15px] min-h-[120px] leading-[1.65] font-sans focus:ring-2 focus:ring-[#F26419]"
                  />
                </div>
              )}

              {/* Pane: Patterns */}
              {editorTab === "patterns" && (
                <div className="space-y-1.5">
                  <label className="block text-[13px] font-semibold text-[#6E6E73] dark:text-[#98989F]">
                    Sentence Patterns — Positive / Negative / Question (format: Label: Formula — Example — Bengali)
                  </label>
                  <textarea
                    rows={6}
                    value={fPatterns}
                    onChange={(e) => setFPatterns(e.target.value)}
                    placeholder="Positive: Subject + verb (+ s/es for he, she, it) — She works in Dhaka. — সে ঢাকায় কাজ করে।"
                    className="w-full border-0 bg-[#F2F2F7] dark:bg-[#2C2C2E] rounded-[10px] p-3 outline-none text-[15px] min-h-[120px] leading-[1.65] font-sans focus:ring-2 focus:ring-[#F26419]"
                  />
                </div>
              )}

              {/* Pane: Speaking */}
              {editorTab === "speaking" && (
                <div className="space-y-1.5">
                  <label className="block text-[13px] font-semibold text-[#6E6E73] dark:text-[#98989F]">
                    Speaking Patterns — sentence frames (format: Frame with ___ — Example — Meaning)
                  </label>
                  <textarea
                    rows={6}
                    value={fSpeaking}
                    onChange={(e) => setFSpeaking(e.target.value)}
                    placeholder="I usually ___ . — I usually drink tea in the morning. — আমি সাধারণত … করি।"
                    className="w-full border-0 bg-[#F2F2F7] dark:bg-[#2C2C2E] rounded-[10px] p-3 outline-none text-[15px] min-h-[120px] leading-[1.65] font-sans focus:ring-2 focus:ring-[#F26419]"
                  />
                </div>
              )}

              {/* Pane: Mistakes */}
              {editorTab === "mistakes" && (
                <div className="space-y-1.5">
                  <label className="block text-[13px] font-semibold text-[#6E6E73] dark:text-[#98989F]">
                    Common Mistakes — wrong → right (format: Wrong → Right (Bangla note))
                  </label>
                  <textarea
                    rows={6}
                    value={fMistakes}
                    onChange={(e) => setFMistakes(e.target.value)}
                    placeholder="She go to school. → She goes to school. (He/She/It-এর পর verb-এর সাথে s/es বসে)"
                    className="w-full border-0 bg-[#F2F2F7] dark:bg-[#2C2C2E] rounded-[10px] p-3 outline-none text-[15px] min-h-[120px] leading-[1.65] font-sans focus:ring-2 focus:ring-[#F26419]"
                  />
                </div>
              )}

              {/* Pane: Quiz (3 Qs) */}
              {editorTab === "quiz" && (
                <div className="space-y-3.5">
                  {fQuiz.map((q, qi) => (
                    <div
                      key={qi}
                      className="border border-[rgba(60,60,67,0.12)] dark:border-[rgba(235,235,245,0.14)] rounded-[12px] p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <b className="text-[14px] font-semibold">Question {qi + 1} of {fQuiz.length}</b>
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[12px] font-semibold bg-[rgba(120,120,128,0.12)] text-[#6E6E73] dark:bg-[rgba(120,120,128,0.24)] dark:text-[#98989F]">
                          Correct: {LETTERS[q.a]}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <input
                          type="text"
                          value={q.s}
                          onChange={(e) => {
                            const val = e.target.value;
                            setFQuiz((prev) => prev.map((item, i) => (i === qi ? { ...item, s: val } : item)));
                          }}
                          placeholder="Situation (e.g. At the office)"
                          className="border-0 bg-[#F2F2F7] dark:bg-[#2C2C2E] rounded-[8px] px-3 py-2 text-[14px] outline-none"
                        />
                        <input
                          type="text"
                          value={q.q}
                          onChange={(e) => {
                            const val = e.target.value;
                            setFQuiz((prev) => prev.map((item, i) => (i === qi ? { ...item, q: val } : item)));
                          }}
                          placeholder="Question text with ___"
                          className="sm:col-span-2 border-0 bg-[#F2F2F7] dark:bg-[#2C2C2E] rounded-[8px] px-3 py-2 text-[14px] outline-none"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                        {[0, 1, 2, 3].map((oi) => (
                          <div key={oi} className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setFQuiz((prev) => prev.map((item, i) => (i === qi ? { ...item, a: oi } : item)));
                              }}
                              className={cn(
                                "size-7 rounded-[7px] flex items-center justify-center font-bold text-xs shrink-0 transition-colors",
                                q.a === oi
                                  ? "bg-[#248A3D] text-white"
                                  : "bg-[rgba(120,120,128,0.14)] text-[#6E6E73] hover:bg-[rgba(120,120,128,0.24)]"
                              )}
                              title="Click to mark as correct answer"
                            >
                              {LETTERS[oi]}
                            </button>
                            <input
                              type="text"
                              value={q.opts[oi] || ""}
                              onChange={(e) => {
                                const val = e.target.value;
                                setFQuiz((prev) =>
                                  prev.map((item, i) => {
                                    if (i !== qi) return item;
                                    const nextOpts = [...item.opts];
                                    nextOpts[oi] = val;
                                    return { ...item, opts: nextOpts };
                                  })
                                );
                              }}
                              placeholder={`Option ${LETTERS[oi]}`}
                              className="w-full border-0 bg-[#F2F2F7] dark:bg-[#2C2C2E] rounded-[8px] px-3 py-1.5 text-[14px] outline-none"
                            />
                          </div>
                        ))}
                      </div>

                      <div>
                        <input
                          type="text"
                          value={q.why}
                          onChange={(e) => {
                            const val = e.target.value;
                            setFQuiz((prev) => prev.map((item, i) => (i === qi ? { ...item, why: val } : item)));
                          }}
                          placeholder="Explanation / why this answer is correct..."
                          className="w-full border-0 bg-[#F2F2F7] dark:bg-[#2C2C2E] rounded-[8px] px-3 py-1.5 text-[13px] text-[#6E6E73] dark:text-[#98989F] outline-none"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Editor Bottom Actions */}
            <div className="flex items-center gap-2.5 pt-2 flex-wrap">
              <button
                onClick={handleSaveLesson}
                disabled={saving}
                className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-[18px] py-[9px] rounded-full text-[15px] font-semibold bg-[#F26419] text-white active:bg-[#D14E0E] dark:bg-[#FF7A33] dark:active:bg-[#FF9A5C] transition-all disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save changes"}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (typeof editingId === "number") {
                    openPreview(editingId);
                  } else {
                    toast.info("Save the new lesson first to preview it as a learner.");
                  }
                }}
                className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-[18px] py-[9px] rounded-full text-[15px] font-semibold bg-white dark:bg-[#1C1C1E] text-foreground shadow-[inset_0_0_0_1px_rgba(60,60,67,0.12)] dark:shadow-[inset_0_0_0_1px_rgba(235,235,245,0.14)] active:scale-[0.98] transition-all"
              >
                Preview as learner
              </button>
              <button
                type="button"
                onClick={() => setCurrentView("lessons")}
                className="inline-flex items-center justify-center min-h-[42px] px-2.5 py-[9px] text-[15px] font-medium text-[#F26419] dark:text-[#FF7A33] hover:underline"
              >
                Cancel
              </button>
            </div>
          </section>
        )}
      </main>

      {/* ============================================================== */}
      {/* SLIDE-UP LEARNER PREVIEW SHEET */}
      {/* ============================================================== */}
      {previewLesson && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewLesson(null)}
          className="fixed inset-0 bg-black/40 backdrop-blur-[2px] flex items-end justify-center z-50 animate-in fade-in duration-200"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#F2F2F7] dark:bg-[#1C1C1E] text-[#1C1C1E] dark:text-[#F2F2F7] w-full max-w-[540px] max-h-[88dvh] overflow-y-auto rounded-t-[20px] p-5 pb-8 shadow-2xl animate-in slide-in-from-bottom duration-200 space-y-4"
          >
            <div className="flex items-center justify-between pb-1 border-b border-[rgba(60,60,67,0.12)] dark:border-[rgba(235,235,245,0.14)]">
              <span className="text-[13px] text-[#6E6E73] dark:text-[#98989F] font-medium">
                {previewLesson.level} · {catById(previewLesson.categoryId).name} · {previewLesson.mins} min · Learner preview
              </span>
              <button
                onClick={() => setPreviewLesson(null)}
                className="size-8 rounded-full bg-[rgba(120,120,128,0.14)] flex items-center justify-center text-[15px] font-bold text-[#6E6E73] hover:text-foreground"
              >
                ✕
              </button>
            </div>

            <div>
              <h2 className="text-[24px] font-bold tracking-[-0.02em] leading-tight">
                {previewLesson.title}
              </h2>
              <p className="font-['Hind_Siliguri'] text-[15.5px] text-[#6E6E73] dark:text-[#98989F] mt-0.5">
                {previewLesson.titleBn}
              </p>
            </div>

            {/* When to use */}
            {Array.isArray(previewLesson.whenUse) && previewLesson.whenUse.length > 0 && (
              <div>
                <div className="text-[12.5px] uppercase tracking-[0.04em] text-[#6E6E73] dark:text-[#98989F] mb-1.5 font-semibold">
                  When to Use
                </div>
                <div className="bg-white dark:bg-[#2C2C2E] rounded-[14px] p-3.5 space-y-2.5 divide-y divide-[rgba(60,60,67,0.08)] dark:divide-[rgba(235,235,245,0.10)]">
                  {previewLesson.whenUse.map((u: any, i: number) => (
                    <div key={i} className={cn("text-[14.5px]", i > 0 && "pt-2")}>
                      <b className="block font-semibold">{u.t}</b>
                      <span className="block font-['Hind_Siliguri'] text-[13px] text-[#6E6E73] dark:text-[#98989F]">{u.b}</span>
                      <span className="block text-[13.5px] text-[#F26419] dark:text-[#FF7A33]">“{u.e}”</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Sentence Patterns */}
            {Array.isArray(previewLesson.patterns) && previewLesson.patterns.length > 0 && (
              <div>
                <div className="text-[12.5px] uppercase tracking-[0.04em] text-[#6E6E73] dark:text-[#98989F] mb-1.5 font-semibold">
                  Sentence Patterns
                </div>
                <div className="bg-white dark:bg-[#2C2C2E] rounded-[14px] p-3.5 space-y-2.5 divide-y divide-[rgba(60,60,67,0.08)] dark:divide-[rgba(235,235,245,0.10)]">
                  {previewLesson.patterns.map((p: any, i: number) => (
                    <div key={i} className={cn("text-[14.5px]", i > 0 && "pt-2")}>
                      <span className="block text-[11px] uppercase tracking-wider font-bold text-[#6E6E73] dark:text-[#98989F]">{p.label}</span>
                      <b className="block font-semibold">{p.f}</b>
                      <span className="block text-[13.5px]">“{p.e}”</span>
                      <span className="block font-['Hind_Siliguri'] text-[13px] text-[#6E6E73] dark:text-[#98989F]">{p.b}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Speaking Patterns */}
            {Array.isArray(previewLesson.speaking) && previewLesson.speaking.length > 0 && (
              <div>
                <div className="text-[12.5px] uppercase tracking-[0.04em] text-[#6E6E73] dark:text-[#98989F] mb-1.5 font-semibold">
                  Speaking Patterns
                </div>
                <div className="bg-white dark:bg-[#2C2C2E] rounded-[14px] p-3.5 space-y-2.5 divide-y divide-[rgba(60,60,67,0.08)] dark:divide-[rgba(235,235,245,0.10)]">
                  {previewLesson.speaking.map((s: any, i: number) => (
                    <div key={i} className={cn("text-[14.5px]", i > 0 && "pt-2")}>
                      <b className="block font-semibold text-[#F26419] dark:text-[#FF7A33]">{s.f}</b>
                      <span className="block text-[13.5px]">“{s.e}”</span>
                      <span className="block font-['Hind_Siliguri'] text-[13px] text-[#6E6E73] dark:text-[#98989F]">{s.m}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Common Mistakes */}
            {Array.isArray(previewLesson.mistakes) && previewLesson.mistakes.length > 0 && (
              <div>
                <div className="text-[12.5px] uppercase tracking-[0.04em] text-[#6E6E73] dark:text-[#98989F] mb-1.5 font-semibold">
                  Common Mistakes
                </div>
                <div className="bg-white dark:bg-[#2C2C2E] rounded-[14px] p-3.5 space-y-2.5 divide-y divide-[rgba(60,60,67,0.08)] dark:divide-[rgba(235,235,245,0.10)]">
                  {previewLesson.mistakes.map((m: any, i: number) => (
                    <div key={i} className={cn("text-[14px] space-y-0.5", i > 0 && "pt-2")}>
                      <div className="text-[#AEAEB2] dark:text-[#636366]">✕ <s>{m.w}</s></div>
                      <div className="font-semibold text-[#248A3D]">✓ {m.r}</div>
                      {m.n && <div className="font-['Hind_Siliguri'] text-[12.5px] text-[#6E6E73] dark:text-[#98989F]">{m.n}</div>}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Lesson Quiz */}
            {Array.isArray(previewLesson.quiz) && previewLesson.quiz.length > 0 && (
              <div>
                <div className="text-[12.5px] uppercase tracking-[0.04em] text-[#6E6E73] dark:text-[#98989F] mb-1.5 font-semibold">
                  Lesson Quiz · {previewLesson.quiz.length} questions
                </div>
                <div className="bg-white dark:bg-[#2C2C2E] rounded-[14px] p-3.5 space-y-3 divide-y divide-[rgba(60,60,67,0.08)] dark:divide-[rgba(235,235,245,0.10)]">
                  {previewLesson.quiz.map((q: any, i: number) => (
                    <div key={i} className={cn("text-[14px]", i > 0 && "pt-2.5")}>
                      <b className="block">Q{i + 1}. {q.q}</b>
                      <span className="block text-[13px] text-[#248A3D] font-medium mt-0.5">
                        Answer: {q.o?.[q.a] || q.opts?.[q.a] || "Option A"}
                      </span>
                      {q.why && <span className="block text-[12px] text-[#6E6E73] dark:text-[#98989F]">{q.why}</span>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function SelectItemOrOption({ value, children }: { value: any; children: React.ReactNode }) {
  return <option value={value}>{children}</option>;
}
