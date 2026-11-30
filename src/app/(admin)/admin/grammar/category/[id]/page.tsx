"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Save,
  ExternalLink,
  BookOpen,
  Plus,
  Trash2,
  FileText,
  Clock,
  Eye,
  Pencil,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface AssociatedLesson {
  id: number;
  slug: string;
  title: string;
  titleBn: string;
  level: string;
  mins: number;
  order: number;
  isPublished: boolean;
}

const COLOR_PRESETS = [
  { label: "Brand Orange", hex: "#F26419" },
  { label: "Blue / Questions", hex: "#2F80ED" },
  { label: "Amber / Modals", hex: "#E0A100" },
  { label: "Green / Structure", hex: "#0F9D6E" },
  { label: "Dark / Conditionals", hex: "#2B2721" },
  { label: "Purple / Accent", hex: "#8B5CF6" },
];

export default function CategoryWorkspacePage() {
  const params = useParams();
  const router = useRouter();
  const idParam = params?.id as string;
  const isNew = idParam === "new";

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Core Category Fields
  const [slug, setSlug] = useState("");
  const [name, setName] = useState("");
  const [nameBn, setNameBn] = useState("");
  const [color, setColor] = useState("#F26419");
  const [desc, setDesc] = useState("");
  const [topics, setTopics] = useState("");
  const [icon, setIcon] = useState("");
  const [order, setOrder] = useState(0);
  const [isPublished, setIsPublished] = useState(true);

  // Associated Lessons
  const [lessons, setLessons] = useState<AssociatedLesson[]>([]);

  useEffect(() => {
    async function loadCategory() {
      if (isNew) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const res = await fetch(`/api/v1/grammar/admin/categories/${idParam}`);
        const data = await res.json();

        if (!data.success || !data.data) {
          toast.error("Category not found");
          router.push("/admin/grammar?tab=categories");
          return;
        }

        const c = data.data;
        setSlug(c.slug || "");
        setName(c.name || "");
        setNameBn(c.nameBn || "");
        setColor(c.color || "#F26419");
        setDesc(c.desc || "");
        setTopics(c.topics || "");
        setIcon(c.icon || "");
        setOrder(c.order ?? 0);
        setIsPublished(c.isPublished ?? true);
        setLessons(Array.isArray(c.lessons) ? c.lessons : []);
      } catch (err: any) {
        toast.error("Error loading category: " + err.message);
      } finally {
        setLoading(false);
      }
    }

    loadCategory();
  }, [idParam, isNew, router]);

  const generateSlugFromName = () => {
    if (!name) return;
    const generated = name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    setSlug(generated);
  };

  const handleSave = async () => {
    if (!name || !nameBn || !slug) {
      toast.error("Please fill in required fields (Name, Bangla Name, Slug)");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name,
        nameBn,
        slug,
        color,
        desc,
        topics,
        icon,
        order: Number(order) || 0,
        isPublished,
      };

      const url = isNew
        ? "/api/v1/grammar/admin/categories"
        : `/api/v1/grammar/admin/categories/${idParam}`;
      const method = isNew ? "POST" : "PATCH";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (data.success) {
        toast.success(isNew ? "Category created!" : "Category saved!");
        if (isNew && data.data?.id) {
          router.push(`/admin/grammar/category/${data.data.id}`);
        }
      } else {
        toast.error(data.message || "Failed to save category");
      }
    } catch {
      toast.error("Error saving category");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-muted-foreground animate-pulse">
        Loading category workspace...
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-16">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
        <div className="flex items-center gap-3">
          <Link href="/admin/grammar?tab=categories">
            <Button variant="ghost" size="icon" className="size-9">
              <ArrowLeft className="size-4" />
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span
                className="size-3.5 rounded-full"
                style={{ backgroundColor: color }}
              />
              <h1 className="text-xl font-bold tracking-tight text-foreground">
                {isNew ? "New Grammar Category" : name || "Edit Category"}
              </h1>
              <Badge variant={isPublished ? "default" : "secondary"}>
                {isPublished ? "Published" : "Draft"}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              {nameBn || "No Bangla name"} · <span className="font-mono">/grammar/{slug || "slug"}</span>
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
            {saving ? "Saving..." : "Save Category"}
          </Button>
        </div>
      </div>

      {/* Category Settings Card */}
      <div className="rounded-xl border bg-card p-6 shadow-xs space-y-5">
        <h3 className="text-base font-semibold text-foreground">Category Details</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-medium text-foreground block mb-1">
              English Name *
            </label>
            <Input
              placeholder="e.g. Core Tenses"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div>
            <label className="text-xs font-medium text-foreground block mb-1">
              Bangla Name *
            </label>
            <Input
              placeholder="e.g. মূল Tense সমূহ"
              value={nameBn}
              onChange={(e) => setNameBn(e.target.value)}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-foreground">URL Slug *</label>
              <button
                type="button"
                onClick={generateSlugFromName}
                className="text-[11px] text-[#F26419] hover:underline"
              >
                Auto-generate
              </button>
            </div>
            <Input
              placeholder="e.g. tenses"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
            />
          </div>

          <div>
            <label className="text-xs font-medium text-foreground block mb-1">
              Color Accent
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                className="size-9 rounded border cursor-pointer shrink-0"
                value={color}
                onChange={(e) => setColor(e.target.value)}
              />
              <Input
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="font-mono text-xs"
              />
            </div>
            <div className="flex flex-wrap gap-1.5 mt-2">
              {COLOR_PRESETS.map((p) => (
                <button
                  key={p.hex}
                  type="button"
                  onClick={() => setColor(p.hex)}
                  className="flex items-center gap-1 text-[11px] px-2 py-0.5 rounded border hover:bg-muted"
                >
                  <span className="size-2 rounded-full" style={{ backgroundColor: p.hex }} />
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <label className="text-xs font-medium text-foreground block mb-1">
            Short Description
          </label>
          <Textarea
            rows={2}
            placeholder="e.g. The 5 tenses that cover almost everything you say every day."
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
          />
        </div>

        <div>
          <label className="text-xs font-medium text-foreground block mb-1">
            Topics Overview Text
          </label>
          <Input
            placeholder="e.g. Present Simple · Present Continuous · Past Simple · Present Perfect · Future"
            value={topics}
            onChange={(e) => setTopics(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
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
                id="catPublish"
                className="size-4 rounded"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
              />
              <label htmlFor="catPublish" className="text-sm cursor-pointer">
                Visible on frontend
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* Associated Lessons List */}
      {!isNew && (
        <div className="rounded-xl border bg-card p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-foreground">
                Lessons in this Category ({lessons.length})
              </h3>
              <p className="text-xs text-muted-foreground">
                Click any lesson to edit its patterns, speaking frames, and quizzes.
              </p>
            </div>

            <Link href={`/admin/grammar/rule/new?categoryId=${idParam}`}>
              <Button size="sm" className="gap-1.5 bg-[#F26419] hover:bg-[#D14E0E] text-white">
                <Plus className="size-3.5" /> Add Lesson
              </Button>
            </Link>
          </div>

          {lessons.length === 0 ? (
            <div className="p-6 text-center text-xs text-muted-foreground border rounded-lg border-dashed">
              No lessons have been added to this category yet.
            </div>
          ) : (
            <div className="divide-y rounded-lg border overflow-hidden">
              {lessons.map((lesson, idx) => (
                <div
                  key={lesson.id}
                  className="p-3 flex items-center justify-between hover:bg-muted/40 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span className="size-6 rounded-full bg-muted flex items-center justify-center font-bold text-xs text-muted-foreground">
                      {idx + 1}
                    </span>
                    <div>
                      <Link
                        href={`/admin/grammar/rule/${lesson.id}`}
                        className="font-medium text-sm text-foreground hover:text-[#F26419] transition-colors"
                      >
                        {lesson.title}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {lesson.titleBn} · Level {lesson.level} · {lesson.mins} min
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Badge variant={lesson.isPublished ? "default" : "secondary"} className="text-[10px]">
                      {lesson.isPublished ? "Published" : "Draft"}
                    </Badge>
                    <Link href={`/admin/grammar/rule/${lesson.id}`}>
                      <Button size="icon" variant="ghost" className="size-7">
                        <Pencil className="size-3.5" />
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
