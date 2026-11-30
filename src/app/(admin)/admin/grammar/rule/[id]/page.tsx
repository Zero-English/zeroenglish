"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Save,
  ExternalLink,
  BookOpen,
  Plus,
  Trash2,
  Check,
  Clock,
  Sparkles,
  Layers,
  HelpCircle,
  AlertTriangle,
  MessageSquare,
  ShieldAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface WhenUseItem {
  t: string;
  b: string;
  e: string;
}

interface PatternItem {
  k?: string;
  label: string;
  f: string;
  e: string;
  b: string;
}

interface SpeakingItem {
  f: string;
  e: string;
  m: string;
}

interface MistakeItem {
  w: string;
  r: string;
  n: string;
}

interface QuizItem {
  s: string;
  q: string;
  o: string[];
  a: number;
  why: string;
}

interface AvailableCategory {
  id: number;
  slug: string;
  name: string;
  nameBn: string;
  color: string;
}

export default function LessonWorkspacePage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();

  const idParam = params?.id as string;
  const isNew = idParam === "new";
  const initialCategoryQuery = searchParams.get("categoryId");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState("meta");

  // Metadata Dropdown Options
  const [categories, setCategories] = useState<AvailableCategory[]>([]);

  // Core Lesson Fields
  const [categoryId, setCategoryId] = useState<number | null>(
    initialCategoryQuery ? parseInt(initialCategoryQuery, 10) : null
  );
  const [slug, setSlug] = useState("");
  const [title, setTitle] = useState("");
  const [titleBn, setTitleBn] = useState("");
  const [level, setLevel] = useState("A1");
  const [mins, setMins] = useState(4);
  const [order, setOrder] = useState(0);
  const [isPublished, setIsPublished] = useState(true);

  // Structured Content Arrays
  const [whenUse, setWhenUse] = useState<WhenUseItem[]>([]);
  const [patterns, setPatterns] = useState<PatternItem[]>([]);
  const [speaking, setSpeaking] = useState<SpeakingItem[]>([]);
  const [mistakes, setMistakes] = useState<MistakeItem[]>([]);
  const [quiz, setQuiz] = useState<QuizItem[]>([]);

  useEffect(() => {
    async function init() {
      try {
        setLoading(true);

        // Load Categories
        const catRes = await fetch("/api/v1/grammar/admin/categories");
        const catData = await catRes.json();
        const cats: AvailableCategory[] = catData.data || [];
        setCategories(cats);

        if (isNew) {
          if (!categoryId && cats.length > 0) {
            setCategoryId(cats[0].id);
          }
          // Seed defaults for a new lesson
          setWhenUse([
            { t: "Habits & routines", b: "প্রতিদিনের অভ্যাস ও রুটিন", e: "I wake up at 6 every day." },
          ]);
          setPatterns([
            { k: "pos", label: "Positive", f: "Subject + verb", e: "She works in Dhaka.", b: "সে ঢাকায় কাজ করে।" },
          ]);
          setSpeaking([
            { f: "I usually ___ .", e: "I usually drink tea.", m: "আমি সাধারণত … করি।" },
          ]);
          setMistakes([
            { w: "She go to school.", r: "She goes to school.", n: "He/She/It এর পর s/es বসে।" },
          ]);
          setQuiz([
            {
              s: "Daily routine",
              q: "Every morning he ___ to work at 8.",
              o: ["goes", "go", "going", "went"],
              a: 0,
              why: "Routine with he takes verb+s.",
            },
          ]);
          setLoading(false);
          return;
        }

        // Load Lesson
        const res = await fetch(`/api/v1/grammar/admin/lessons/${idParam}`);
        const data = await res.json();

        if (!data.success || !data.data) {
          toast.error("Lesson not found");
          router.push("/admin/grammar?tab=lessons");
          return;
        }

        const l = data.data;
        setCategoryId(l.categoryId);
        setSlug(l.slug || "");
        setTitle(l.title || "");
        setTitleBn(l.titleBn || "");
        setLevel(l.level || "A1");
        setMins(l.mins ?? 4);
        setOrder(l.order ?? 0);
        setIsPublished(l.isPublished ?? true);

        setWhenUse(Array.isArray(l.whenUse) ? l.whenUse : []);
        setPatterns(Array.isArray(l.patterns) ? l.patterns : []);
        setSpeaking(Array.isArray(l.speaking) ? l.speaking : []);
        setMistakes(Array.isArray(l.mistakes) ? l.mistakes : []);
        setQuiz(Array.isArray(l.quiz) ? l.quiz : []);
      } catch (err: any) {
        toast.error("Error loading lesson: " + err.message);
      } finally {
        setLoading(false);
      }
    }

    init();
  }, [idParam, isNew, categoryId, router]);

  const generateSlugFromTitle = () => {
    if (!title) return;
    const generated = title
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    setSlug(generated);
  };

  const handleSave = async () => {
    if (!title || !titleBn || !slug || !categoryId) {
      toast.error("Please fill in required fields (Title, Bangla Title, Slug, Category)");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title,
        titleBn,
        slug,
        categoryId,
        level,
        mins: Number(mins) || 4,
        order: Number(order) || 0,
        isPublished,
        whenUse,
        patterns,
        speaking,
        mistakes,
        quiz,
      };

      const url = isNew
        ? "/api/v1/grammar/admin/lessons"
        : `/api/v1/grammar/admin/lessons/${idParam}`;
      const method = isNew ? "POST" : "PATCH";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (data.success) {
        toast.success(isNew ? "Lesson created successfully!" : "Lesson saved successfully!");
        if (isNew && data.data?.id) {
          router.push(`/admin/grammar/rule/${data.data.id}`);
        }
      } else {
        toast.error(data.message || "Failed to save lesson");
      }
    } catch {
      toast.error("Error saving lesson");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-muted-foreground animate-pulse">
        Loading lesson workspace...
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-16">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
        <div className="flex items-center gap-3">
          <Link href="/admin/grammar?tab=lessons">
            <Button variant="ghost" size="icon" className="size-9">
              <ArrowLeft className="size-4" />
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-foreground">
                {isNew ? "New Grammar Lesson" : title || "Edit Lesson"}
              </h1>
              <Badge variant={isPublished ? "default" : "secondary"}>
                {isPublished ? "Published" : "Draft"}
              </Badge>
              <Badge variant="outline" className="font-mono text-xs">
                Level {level}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              {titleBn || "No Bangla title yet"} · <span className="font-mono">/grammar/{slug || "slug"}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!isNew && slug && (
            <Link href={`/grammar/${slug}`} target="_blank">
              <Button variant="outline" size="sm" className="gap-2">
                <ExternalLink className="size-4" />
                Live Preview
              </Button>
            </Link>
          )}

          <Button
            onClick={handleSave}
            disabled={saving}
            className="gap-2 bg-[#F26419] hover:bg-[#D14E0E] text-white"
          >
            <Save className="size-4" />
            {saving ? "Saving..." : "Save Lesson"}
          </Button>
        </div>
      </div>

      {/* Main Workspace Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid grid-cols-6 w-full max-w-3xl">
          <TabsTrigger value="meta" className="text-xs">
            Overview
          </TabsTrigger>
          <TabsTrigger value="when" className="text-xs">
            When to Use ({whenUse.length})
          </TabsTrigger>
          <TabsTrigger value="patterns" className="text-xs">
            Patterns ({patterns.length})
          </TabsTrigger>
          <TabsTrigger value="speaking" className="text-xs">
            Speaking ({speaking.length})
          </TabsTrigger>
          <TabsTrigger value="mistakes" className="text-xs">
            Mistakes ({mistakes.length})
          </TabsTrigger>
          <TabsTrigger value="quiz" className="text-xs">
            Quiz ({quiz.length})
          </TabsTrigger>
        </TabsList>

        {/* 1. OVERVIEW & METADATA TAB */}
        <TabsContent value="meta" className="space-y-4 pt-4">
          <div className="rounded-xl border bg-card p-6 shadow-xs space-y-4">
            <h3 className="text-base font-semibold text-foreground">Lesson Core Information</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-medium text-foreground block mb-1">
                  English Title *
                </label>
                <Input
                  placeholder="e.g. Present Simple"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              <div>
                <label className="text-xs font-medium text-foreground block mb-1">
                  Bangla Title *
                </label>
                <Input
                  placeholder="e.g. বর্তমান সাধারণ কাল"
                  value={titleBn}
                  onChange={(e) => setTitleBn(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-foreground">URL Slug *</label>
                  <button
                    type="button"
                    onClick={generateSlugFromTitle}
                    className="text-[11px] text-[#F26419] hover:underline"
                  >
                    Auto-generate
                  </button>
                </div>
                <Input
                  placeholder="e.g. present-simple"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                />
              </div>

              <div>
                <label className="text-xs font-medium text-foreground block mb-1">
                  Parent Category *
                </label>
                <Select
                  value={categoryId?.toString() || ""}
                  onValueChange={(v) => setCategoryId(parseInt(v, 10))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.id.toString()}>
                        {c.name} ({c.nameBn})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-xs font-medium text-foreground block mb-1">
                  CEFR Level
                </label>
                <Select value={level} onValueChange={setLevel}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="A1">Level A1 (Beginner)</SelectItem>
                    <SelectItem value="A2">Level A2 (Elementary)</SelectItem>
                    <SelectItem value="B1">Level B1 (Intermediate)</SelectItem>
                    <SelectItem value="B2">Level B2 (Upper Intermediate)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              <div>
                <label className="text-xs font-medium text-foreground block mb-1">
                  Estimated Reading (Mins)
                </label>
                <Input
                  type="number"
                  value={mins}
                  onChange={(e) => setMins(parseInt(e.target.value, 10) || 4)}
                />
              </div>

              <div>
                <label className="text-xs font-medium text-foreground block mb-1">
                  Display Order
                </label>
                <Input
                  type="number"
                  value={order}
                  onChange={(e) => setOrder(parseInt(e.target.value, 10) || 0)}
                />
              </div>

              <div>
                <label className="text-xs font-medium text-foreground block mb-1">
                  Publish Status
                </label>
                <div className="flex items-center h-10 gap-2">
                  <input
                    type="checkbox"
                    id="lessonPublish"
                    className="size-4 rounded"
                    checked={isPublished}
                    onChange={(e) => setIsPublished(e.target.checked)}
                  />
                  <label htmlFor="lessonPublish" className="text-sm cursor-pointer">
                    Publish immediately on frontend
                  </label>
                </div>
              </div>
            </div>
          </div>
        </TabsContent>

        {/* 2. WHEN TO USE TAB */}
        <TabsContent value="when" className="space-y-4 pt-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">
              Define the real-world situations when a learner should use this grammar rule.
            </p>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                setWhenUse((prev) => [
                  ...prev,
                  { t: "Usage context", b: "বাংলা বিবরণ", e: "Example sentence." },
                ])
              }
              className="gap-1.5"
            >
              <Plus className="size-3.5" /> Add Situation
            </Button>
          </div>

          <div className="space-y-3">
            {whenUse.map((item, idx) => (
              <div key={idx} className="rounded-xl border bg-card p-4 space-y-3 relative group">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#F26419] uppercase tracking-wider">
                    Situation #{idx + 1}
                  </span>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-7 text-destructive hover:text-destructive/80"
                    onClick={() => setWhenUse((prev) => prev.filter((_, i) => i !== idx))}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-muted-foreground block mb-1">
                      Topic / Situation (EN)
                    </label>
                    <Input
                      value={item.t}
                      placeholder="e.g. Habits & routines"
                      onChange={(e) => {
                        const val = e.target.value;
                        setWhenUse((prev) =>
                          prev.map((row, i) => (i === idx ? { ...row, t: val } : row))
                        );
                      }}
                    />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground block mb-1">
                      Bangla Meaning (BN)
                    </label>
                    <Input
                      value={item.b}
                      placeholder="e.g. প্রতিদিনের অভ্যাস ও রুটিন"
                      onChange={(e) => {
                        const val = e.target.value;
                        setWhenUse((prev) =>
                          prev.map((row, i) => (i === idx ? { ...row, b: val } : row))
                        );
                      }}
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs text-muted-foreground block mb-1">
                    Example Sentence
                  </label>
                  <Input
                    value={item.e}
                    placeholder="e.g. I wake up at 6 every day."
                    onChange={(e) => {
                      const val = e.target.value;
                      setWhenUse((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, e: val } : row))
                      );
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </TabsContent>

        {/* 3. SENTENCE PATTERNS TAB */}
        <TabsContent value="patterns" className="space-y-4 pt-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">
              Define the positive, negative, and question formulas with clear examples and Bangla meanings.
            </p>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                setPatterns((prev) => [
                  ...prev,
                  {
                    k: "pos",
                    label: "Positive",
                    f: "Subject + verb",
                    e: "She works.",
                    b: "সে কাজ করে।",
                  },
                ])
              }
              className="gap-1.5"
            >
              <Plus className="size-3.5" /> Add Pattern
            </Button>
          </div>

          <div className="space-y-3">
            {patterns.map((item, idx) => (
              <div key={idx} className="rounded-xl border bg-card p-4 space-y-3 relative group">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#F26419] uppercase tracking-wider">
                    Pattern #{idx + 1}
                  </span>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-7 text-destructive hover:text-destructive/80"
                    onClick={() => setPatterns((prev) => prev.filter((_, i) => i !== idx))}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-muted-foreground block mb-1">
                      Label (e.g. Positive / Negative / Question)
                    </label>
                    <Input
                      value={item.label}
                      placeholder="e.g. Positive"
                      onChange={(e) => {
                        const val = e.target.value;
                        setPatterns((prev) =>
                          prev.map((row, i) => (i === idx ? { ...row, label: val } : row))
                        );
                      }}
                    />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground block mb-1">
                      Formula / Structure
                    </label>
                    <Input
                      value={item.f}
                      placeholder="e.g. Subject + verb (+ s / es for he, she, it)"
                      onChange={(e) => {
                        const val = e.target.value;
                        setPatterns((prev) =>
                          prev.map((row, i) => (i === idx ? { ...row, f: val } : row))
                        );
                      }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-muted-foreground block mb-1">
                      Example Sentence
                    </label>
                    <Input
                      value={item.e}
                      placeholder="e.g. She works in Dhaka."
                      onChange={(e) => {
                        const val = e.target.value;
                        setPatterns((prev) =>
                          prev.map((row, i) => (i === idx ? { ...row, e: val } : row))
                        );
                      }}
                    />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground block mb-1">
                      Bangla Translation
                    </label>
                    <Input
                      value={item.b}
                      placeholder="e.g. সে ঢাকায় কাজ করে।"
                      onChange={(e) => {
                        const val = e.target.value;
                        setPatterns((prev) =>
                          prev.map((row, i) => (i === idx ? { ...row, b: val } : row))
                        );
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </TabsContent>

        {/* 4. SPEAKING PATTERNS TAB */}
        <TabsContent value="speaking" className="space-y-4 pt-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">
              Conversational speaking frames for everyday speaking. Use <code>___</code> to indicate fill-in blanks.
            </p>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                setSpeaking((prev) => [
                  ...prev,
                  { f: "I usually ___ .", e: "I usually drink tea.", m: "আমি সাধারণত … করি।" },
                ])
              }
              className="gap-1.5"
            >
              <Plus className="size-3.5" /> Add Speaking Frame
            </Button>
          </div>

          <div className="space-y-3">
            {speaking.map((item, idx) => (
              <div key={idx} className="rounded-xl border bg-card p-4 space-y-3 relative group">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#F26419] uppercase tracking-wider">
                    Speaking Frame #{idx + 1}
                  </span>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-7 text-destructive hover:text-destructive/80"
                    onClick={() => setSpeaking((prev) => prev.filter((_, i) => i !== idx))}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>

                <div>
                  <label className="text-xs text-muted-foreground block mb-1">
                    Frame Template (use <code>___</code> for blank)
                  </label>
                  <Input
                    value={item.f}
                    placeholder="e.g. I usually ___ ."
                    onChange={(e) => {
                      const val = e.target.value;
                      setSpeaking((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, f: val } : row))
                      );
                    }}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-muted-foreground block mb-1">
                      Example Sentence
                    </label>
                    <Input
                      value={item.e}
                      placeholder="e.g. I usually drink tea in the morning."
                      onChange={(e) => {
                        const val = e.target.value;
                        setSpeaking((prev) =>
                          prev.map((row, i) => (i === idx ? { ...row, e: val } : row))
                        );
                      }}
                    />
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground block mb-1">
                      Bangla Meaning
                    </label>
                    <Input
                      value={item.m}
                      placeholder="e.g. আমি সাধারণত … করি।"
                      onChange={(e) => {
                        const val = e.target.value;
                        setSpeaking((prev) =>
                          prev.map((row, i) => (i === idx ? { ...row, m: val } : row))
                        );
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </TabsContent>

        {/* 5. COMMON MISTAKES TAB */}
        <TabsContent value="mistakes" className="space-y-4 pt-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">
              Highlight common errors with wrong sentence, correct sentence, and a friendly Bangla explanation.
            </p>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                setMistakes((prev) => [
                  ...prev,
                  {
                    w: "She go to school.",
                    r: "She goes to school.",
                    n: "He/She/It এর পর verb-এর সাথে s/es বসে।",
                  },
                ])
              }
              className="gap-1.5"
            >
              <Plus className="size-3.5" /> Add Common Mistake
            </Button>
          </div>

          <div className="space-y-3">
            {mistakes.map((item, idx) => (
              <div key={idx} className="rounded-xl border bg-card p-4 space-y-3 relative group">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-destructive uppercase tracking-wider">
                    Common Mistake #{idx + 1}
                  </span>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-7 text-destructive hover:text-destructive/80"
                    onClick={() => setMistakes((prev) => prev.filter((_, i) => i !== idx))}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-destructive font-medium block mb-1">
                      ✕ Incorrect Sentence
                    </label>
                    <Input
                      value={item.w}
                      placeholder="e.g. She go to school."
                      onChange={(e) => {
                        const val = e.target.value;
                        setMistakes((prev) =>
                          prev.map((row, i) => (i === idx ? { ...row, w: val } : row))
                        );
                      }}
                    />
                  </div>
                  <div>
                    <label className="text-xs text-emerald-600 dark:text-emerald-400 font-medium block mb-1">
                      ✓ Correct Sentence
                    </label>
                    <Input
                      value={item.r}
                      placeholder="e.g. She goes to school."
                      onChange={(e) => {
                        const val = e.target.value;
                        setMistakes((prev) =>
                          prev.map((row, i) => (i === idx ? { ...row, r: val } : row))
                        );
                      }}
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs text-muted-foreground block mb-1">
                    Bangla Explanation Note
                  </label>
                  <Input
                    value={item.n}
                    placeholder="e.g. He / She / It-এর পর verb-এর শেষে s বা es যোগ হয়।"
                    onChange={(e) => {
                      const val = e.target.value;
                      setMistakes((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, n: val } : row))
                      );
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </TabsContent>

        {/* 6. INTERACTIVE QUIZ TAB */}
        <TabsContent value="quiz" className="space-y-4 pt-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">
              Real-life situation questions to test comprehension. 3 questions recommended per lesson.
            </p>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                setQuiz((prev) => [
                  ...prev,
                  {
                    s: "At the office",
                    q: "Every morning he ___ to work.",
                    o: ["goes", "go", "going", "went"],
                    a: 0,
                    why: "Every morning is a routine, he takes goes.",
                  },
                ])
              }
              className="gap-1.5"
            >
              <Plus className="size-3.5" /> Add Quiz Question
            </Button>
          </div>

          <div className="space-y-4">
            {quiz.map((item, idx) => (
              <div key={idx} className="rounded-xl border bg-card p-5 space-y-4 relative group">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                      Question #{idx + 1}
                    </span>
                    <Badge variant="outline" className="text-xs">
                      Correct: Option {String.fromCharCode(65 + item.a)}
                    </Badge>
                  </div>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-7 text-destructive hover:text-destructive/80"
                    onClick={() => setQuiz((prev) => prev.filter((_, i) => i !== idx))}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs text-muted-foreground block mb-1">
                      Situation / Context
                    </label>
                    <Input
                      value={item.s}
                      placeholder="e.g. At the office"
                      onChange={(e) => {
                        const val = e.target.value;
                        setQuiz((prev) =>
                          prev.map((row, i) => (i === idx ? { ...row, s: val } : row))
                        );
                      }}
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="text-xs text-muted-foreground block mb-1">
                      Question Text (use <code>___</code> for blank)
                    </label>
                    <Input
                      value={item.q}
                      placeholder="e.g. Rahim is a teacher. Every morning he ___ to school at 8."
                      onChange={(e) => {
                        const val = e.target.value;
                        setQuiz((prev) =>
                          prev.map((row, i) => (i === idx ? { ...row, q: val } : row))
                        );
                      }}
                    />
                  </div>
                </div>

                {/* 4 Options */}
                <div>
                  <label className="text-xs text-muted-foreground block mb-2">
                    Options & Correct Answer Selection:
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {[0, 1, 2, 3].map((optIdx) => {
                      const letter = String.fromCharCode(65 + optIdx);
                      const isCorrect = item.a === optIdx;

                      return (
                        <div
                          key={optIdx}
                          className={cn(
                            "flex items-center gap-2 p-2 rounded-lg border transition-colors",
                            isCorrect
                              ? "border-emerald-500 bg-emerald-500/5 dark:bg-emerald-500/10"
                              : "border-border"
                          )}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setQuiz((prev) =>
                                prev.map((row, i) => (i === idx ? { ...row, a: optIdx } : row))
                              );
                            }}
                            className={cn(
                              "size-7 rounded flex items-center justify-center font-bold text-xs shrink-0 cursor-pointer transition-colors",
                              isCorrect
                                ? "bg-emerald-500 text-white"
                                : "bg-muted text-muted-foreground hover:bg-muted/80"
                            )}
                            title="Click to mark as correct answer"
                          >
                            {letter}
                          </button>
                          <Input
                            className="h-8 text-sm"
                            value={item.o[optIdx] || ""}
                            placeholder={`Option ${letter}`}
                            onChange={(e) => {
                              const val = e.target.value;
                              setQuiz((prev) =>
                                prev.map((row, i) => {
                                  if (i !== idx) return row;
                                  const newOpts = [...(row.o || [])];
                                  newOpts[optIdx] = val;
                                  return { ...row, o: newOpts };
                                })
                              );
                            }}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="text-xs text-muted-foreground block mb-1">
                    Explanation / Why this answer is correct
                  </label>
                  <Textarea
                    rows={2}
                    value={item.why}
                    placeholder='e.g. “Every morning” is a routine, and “he” takes verb + s — goes.'
                    onChange={(e) => {
                      const val = e.target.value;
                      setQuiz((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, why: val } : row))
                      );
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
