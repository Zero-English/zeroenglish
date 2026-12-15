"use client";

import { useEffect, useState } from "react";
import { ChevronDown, ListChecks, Send } from "lucide-react";
import { toast } from "sonner";
import { useT } from "@/components/language-provider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const CARD =
  "rounded-[20px] border border-border/60 bg-card shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden";
const SECTION_H =
  "text-[12.5px] font-semibold uppercase tracking-[0.05em] text-muted-foreground mx-4 mt-5 mb-2";
const FIELD = "px-4 py-3 border-t border-border/50 first:border-t-0";
const LABEL = "block text-[12.5px] font-medium text-muted-foreground mb-1";
const INPUT =
  "w-full bg-transparent text-[15.5px] text-foreground placeholder:text-muted-foreground/50 outline-none";

type Difficulty = "BEGINNER" | "INTERMEDIATE" | "ADVANCED";

interface GrammarCategory {
  id: number;
  titleEn: string;
  titleBn: string;
  sectionTitleEn?: string;
}

interface RuleSubmission {
  id: number;
  slug: string;
  titleEn: string;
  titleBn: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  isPublished: boolean;
  createdAt: string;
  category: {
    id: number;
    titleEn: string;
    titleBn: string;
  };
}

function splitLines(value: string): string[] {
  return value
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function messageFrom(json: unknown, fallback: string): string {
  if (json && typeof json === "object" && "message" in json) {
    const message = (json as { message?: unknown }).message;
    if (typeof message === "string" && message.trim()) return message;
  }
  return fallback;
}

export function GrammarCurriculumContributeFlow() {
  const t = useT();
  const [submittingKey, setSubmittingKey] = useState(0);

  return (
    <div className="space-y-6">
      <GrammarCurriculumRuleForm
        onSubmitted={() => setSubmittingKey((value) => value + 1)}
      />
      <MyCurriculumGrammarRuleSubmissions key={submittingKey} />
    </div>
  );
}

function GrammarCurriculumRuleForm({ onSubmitted }: { onSubmitted: () => void }) {
  const t = useT();
  const [categories, setCategories] = useState<GrammarCategory[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [categoryError, setCategoryError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [categoryId, setCategoryId] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [titleEn, setTitleEn] = useState("");
  const [titleBn, setTitleBn] = useState("");
  const [difficulty, setDifficulty] = useState<Difficulty>("BEGINNER");
  const [estimatedMinutes, setEstimatedMinutes] = useState("8");
  const [shortDescriptionEn, setShortDescriptionEn] = useState("");
  const [shortDescriptionBn, setShortDescriptionBn] = useState("");
  const [formulaOrPattern, setFormulaOrPattern] = useState("");
  const [introductionEn, setIntroductionEn] = useState("");
  const [introductionBn, setIntroductionBn] = useState("");
  const [summaryEn, setSummaryEn] = useState("");
  const [summaryBn, setSummaryBn] = useState("");
  const [keyRulesEn, setKeyRulesEn] = useState("");
  const [keyRulesBn, setKeyRulesBn] = useState("");
  const [examplesEn, setExamplesEn] = useState("");
  const [examplesBn, setExamplesBn] = useState("");
  const [mistakes, setMistakes] = useState("");
  const [corrections, setCorrections] = useState("");

  const [descOpen, setDescOpen] = useState(false);
  const [introOpen, setIntroOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/v1/grammar/sections")
      .then(async (response) => {
        const json = await response.json();
        if (!response.ok || !json.success || !Array.isArray(json.data)) {
          throw new Error(messageFrom(json, "Could not load grammar categories."));
        }

        const options: GrammarCategory[] = json.data.flatMap(
          (section: {
            titleEn: string;
            categories?: Array<{
              id: number;
              titleEn: string;
              titleBn: string;
            }>;
          }) =>
            (section.categories ?? []).map((category) => ({
              ...category,
              sectionTitleEn: section.titleEn,
            }))
        );

        if (!cancelled) {
          setCategories(options);
          setCategoryError(null);
          if (options[0]) setCategoryId(String(options[0].id));
        }
      })
      .catch((reason: unknown) => {
        if (!cancelled) {
          setCategoryError(
            reason instanceof Error
              ? reason.message
              : "Could not load grammar categories."
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingCategories(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    if (!categoryId) {
      setError(t("একটি ব্যাকরণ বিভাগ নির্বাচন করুন।", "Select a grammar category."));
      return;
    }

    const effectiveSlug = (slug.trim() || slugify(titleEn)).toLowerCase();
    if (!effectiveSlug || !titleEn.trim() || !titleBn.trim()) {
      setError(
        t(
          "ইংরেজি ও বাংলা শিরোনাম এবং স্লাগ আবশ্যক।",
          "English title, Bangla title, and slug are required."
        )
      );
      return;
    }

    const keyEn = splitLines(keyRulesEn);
    const keyBn = splitLines(keyRulesBn);
    if (keyEn.length === 0 || keyEn.length !== keyBn.length) {
      setError(
        t(
          "ইংরেজি ও বাংলা মূল নিয়মের লাইন সংখ্যা সমান হতে হবে।",
          "Provide matching lines for English and Bangla key rules."
        )
      );
      return;
    }

    const exampleEn = splitLines(examplesEn);
    const exampleBn = splitLines(examplesBn);
    if (exampleEn.length === 0) {
      setError(t("কমপক্ষে একটি উদাহরণ দিন।", "Add at least one example."));
      return;
    }

    const incorrect = splitLines(mistakes);
    const correct = splitLines(corrections);
    if (incorrect.length !== correct.length) {
      setError(
        t(
          "প্রতিটি ভুলের জন্য সঠিক বাক্য দিন।",
          "Add one correction for each common mistake."
        )
      );
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/v1/grammar/contributor/rules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: effectiveSlug,
          categoryId: Number(categoryId),
          titleEn: titleEn.trim(),
          titleBn: titleBn.trim(),
          shortDescriptionEn:
            shortDescriptionEn.trim() || titleEn.trim(),
          shortDescriptionBn:
            shortDescriptionBn.trim() || titleBn.trim(),
          difficulty,
          estimatedMinutes: Number(estimatedMinutes) || 8,
          formulaOrPattern: formulaOrPattern.trim(),
          introductionEn: introductionEn.trim(),
          introductionBn: introductionBn.trim(),
          summaryEn: summaryEn.trim(),
          summaryBn: summaryBn.trim(),
          keyRules: keyEn.map((ruleEn, index) => ({
            ruleEn,
            ruleBn: keyBn[index],
          })),
          examples: Array.from(
            { length: Math.max(exampleEn.length, exampleBn.length) },
            (_, index) => ({
              en: exampleEn[index] ?? "",
              bn: exampleBn[index] ?? "",
            })
          ),
          commonMistakes: incorrect.map((incorrectText, index) => ({
            incorrect: incorrectText,
            correct: correct[index],
          })),
          comparisons: [],
        }),
      });
      const json = await response.json();
      if (!response.ok || !json.success) {
        throw new Error(messageFrom(json, "Could not submit grammar rule."));
      }

      toast.success(
        t(
          "ব্যাকরণ নিয়মটি এডমিন পর্যালোচনার জন্য জমা হয়েছে।",
          "Grammar rule submitted for admin review."
        )
      );
      setCategoryId(categories[0] ? String(categories[0].id) : "");
      setSlug("");
      setSlugTouched(false);
      setTitleEn("");
      setTitleBn("");
      setDifficulty("BEGINNER");
      setEstimatedMinutes("8");
      setShortDescriptionEn("");
      setShortDescriptionBn("");
      setFormulaOrPattern("");
      setIntroductionEn("");
      setIntroductionBn("");
      setSummaryEn("");
      setSummaryBn("");
      setKeyRulesEn("");
      setKeyRulesBn("");
      setExamplesEn("");
      setExamplesBn("");
      setMistakes("");
      setCorrections("");
      onSubmitted();
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Could not submit grammar rule."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-1">
      {categoryError ? (
        <p className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive mb-3">
          {categoryError}
        </p>
      ) : null}
      {!loadingCategories && !categoryError && categories.length === 0 ? (
        <p className="rounded-xl bg-amber-500/10 p-3 text-sm text-amber-700 dark:text-amber-300 mb-3">
          {t(
            "এখন কোনো প্রকাশিত ব্যাকরণ বিভাগ নেই। পরে আবার চেষ্টা করুন।",
            "There are no published grammar categories available yet. Please try again later."
          )}
        </p>
      ) : null}

      <div className={cn(SECTION_H, "mt-1")}>{t("লেসন", "Lesson")}</div>
      <div className={CARD}>
        <div className={FIELD}>
          <label className={LABEL}>{t("ক্যাটাগরি", "Category")}</label>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            disabled={loadingCategories || categories.length === 0}
            className={cn(INPUT, "cursor-pointer")}
          >
            {loadingCategories ? (
              <option value="" className="bg-card">
                {t("লোড হচ্ছে...", "Loading...")}
              </option>
            ) : (
              categories.map((cat) => (
                <option key={cat.id} value={String(cat.id)} className="bg-card">
                  {cat.sectionTitleEn ? `${cat.sectionTitleEn} — ` : ""}
                  {cat.titleEn}
                </option>
              ))
            )}
          </select>
        </div>

        <div className={FIELD}>
          <label className={LABEL}>
            {t("শিরোনাম (ইংরেজি) *", "Title (English) *")}
          </label>
          <input
            type="text"
            value={titleEn}
            onChange={(e) => {
              const val = e.target.value;
              setTitleEn(val);
              if (!slugTouched) setSlug(slugify(val));
            }}
            placeholder="e.g. Present Simple"
            className={INPUT}
          />
        </div>

        <div className={FIELD}>
          <label className={LABEL}>
            {t("শিরোনাম (বাংলা) *", "Title (বাংলা) *")}
          </label>
          <input
            type="text"
            value={titleBn}
            onChange={(e) => setTitleBn(e.target.value)}
            placeholder="বাংলা শিরোনাম"
            className={INPUT}
          />
        </div>

        <div className={FIELD}>
          <label className={LABEL}>{t("Slug (অটো)", "Slug (auto)")}</label>
          <input
            type="text"
            value={slug}
            onChange={(e) => {
              setSlugTouched(true);
              setSlug(e.target.value);
            }}
            placeholder="auto-from-title"
            className={INPUT}
          />
        </div>

        <div className={FIELD}>
          <label className={LABEL}>{t("কঠিনতা", "Difficulty")}</label>
          <div className="grid grid-cols-3 gap-0.5 rounded-[11px] bg-muted p-0.5">
            {(["BEGINNER", "INTERMEDIATE", "ADVANCED"] as Difficulty[]).map(
              (diff) => (
                <button
                  key={diff}
                  type="button"
                  onClick={() => setDifficulty(diff)}
                  className={cn(
                    "min-h-[34px] rounded-[9px] text-[12.5px] font-medium transition-all cursor-pointer",
                    difficulty === diff
                      ? "bg-card text-foreground font-semibold shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {diff}
                </button>
              )
            )}
          </div>
        </div>

        <div className={FIELD}>
          <label className={LABEL}>
            {t("আনুমানিক সময় (মিনিট)", "Estimated minutes")}
          </label>
          <input
            type="number"
            min={1}
            max={120}
            value={estimatedMinutes}
            onChange={(e) => setEstimatedMinutes(e.target.value)}
            className={INPUT}
          />
        </div>

        <div className={FIELD}>
          <label className={LABEL}>
            {t("ফর্মুলা / প্যাটার্ন", "Formula / Pattern")}
          </label>
          <input
            type="text"
            value={formulaOrPattern}
            onChange={(e) => setFormulaOrPattern(e.target.value)}
            placeholder="Subject + base verb"
            className={INPUT}
          />
        </div>
      </div>

      {/* Collapsible Short description */}
      <div className={cn(CARD, "mt-4")}>
        <button
          type="button"
          onClick={() => setDescOpen((o) => !o)}
          className="flex w-full items-center justify-between px-4 py-3.5 text-[15px] font-semibold text-foreground hover:bg-muted/40 transition-colors cursor-pointer"
        >
          <span>{t("সংক্ষিপ্ত বিবরণ", "Short description")}</span>
          <ChevronDown
            className={cn(
              "size-4 text-muted-foreground transition-transform",
              descOpen && "rotate-180"
            )}
          />
        </button>
        {descOpen ? (
          <div className="divide-y divide-border/50 border-t border-border/50">
            <div className={FIELD}>
              <label className={LABEL}>
                {t("বিবরণ (ইংরেজি)", "Description (English)")}
              </label>
              <textarea
                rows={2}
                value={shortDescriptionEn}
                onChange={(e) => setShortDescriptionEn(e.target.value)}
                placeholder="One or two lines"
                className={cn(INPUT, "resize-y leading-relaxed")}
              />
            </div>
            <div className={FIELD}>
              <label className={LABEL}>
                {t("বিবরণ (বাংলা)", "Description (বাংলা)")}
              </label>
              <textarea
                rows={2}
                value={shortDescriptionBn}
                onChange={(e) => setShortDescriptionBn(e.target.value)}
                placeholder="বাংলায় সংক্ষিপ্ত বিবরণ"
                className={cn(INPUT, "resize-y leading-relaxed")}
              />
            </div>
          </div>
        ) : null}
      </div>

      {/* Collapsible Introduction & summary */}
      <div className={cn(CARD, "mt-3")}>
        <button
          type="button"
          onClick={() => setIntroOpen((o) => !o)}
          className="flex w-full items-center justify-between px-4 py-3.5 text-[15px] font-semibold text-foreground hover:bg-muted/40 transition-colors cursor-pointer"
        >
          <span>{t("ভূমিকা ও সারসংক্ষেপ", "Introduction & summary")}</span>
          <ChevronDown
            className={cn(
              "size-4 text-muted-foreground transition-transform",
              introOpen && "rotate-180"
            )}
          />
        </button>
        {introOpen ? (
          <div className="divide-y divide-border/50 border-t border-border/50">
            <div className={FIELD}>
              <label className={LABEL}>
                {t("ভূমিকা (ইংরেজি)", "Introduction (English)")}
              </label>
              <textarea
                rows={3}
                value={introductionEn}
                onChange={(e) => setIntroductionEn(e.target.value)}
                className={cn(INPUT, "resize-y leading-relaxed")}
              />
            </div>
            <div className={FIELD}>
              <label className={LABEL}>
                {t("ভূমিকা (বাংলা)", "Introduction (বাংলা)")}
              </label>
              <textarea
                rows={3}
                value={introductionBn}
                onChange={(e) => setIntroductionBn(e.target.value)}
                className={cn(INPUT, "resize-y leading-relaxed")}
              />
            </div>
            <div className={FIELD}>
              <label className={LABEL}>
                {t("সারসংক্ষেপ (ইংরেজি)", "Summary (English)")}
              </label>
              <textarea
                rows={2}
                value={summaryEn}
                onChange={(e) => setSummaryEn(e.target.value)}
                className={cn(INPUT, "resize-y leading-relaxed")}
              />
            </div>
            <div className={FIELD}>
              <label className={LABEL}>
                {t("সারসংক্ষেপ (বাংলা)", "Summary (বাংলা)")}
              </label>
              <textarea
                rows={2}
                value={summaryBn}
                onChange={(e) => setSummaryBn(e.target.value)}
                className={cn(INPUT, "resize-y leading-relaxed")}
              />
            </div>
          </div>
        ) : null}
      </div>

      <div className={SECTION_H}>
        {t("নিয়ম ও উদাহরণ", "Rules & Examples")}
      </div>
      <div className={CARD}>
        <div className={FIELD}>
          <label className={LABEL}>
            {t(
              "মূল নিয়ম (ইংরেজি) — প্রতি লাইনে একটি *",
              "Key rules (English) — one per line *"
            )}
          </label>
          <textarea
            rows={3}
            value={keyRulesEn}
            onChange={(e) => setKeyRulesEn(e.target.value)}
            className={cn(INPUT, "resize-y leading-relaxed")}
          />
        </div>
        <div className={FIELD}>
          <label className={LABEL}>
            {t(
              "মূল নিয়ম (বাংলা) — প্রতি লাইনে একটি *",
              "Key rules (বাংলা) — one per line *"
            )}
          </label>
          <textarea
            rows={3}
            value={keyRulesBn}
            onChange={(e) => setKeyRulesBn(e.target.value)}
            className={cn(INPUT, "resize-y leading-relaxed")}
          />
        </div>
        <div className={FIELD}>
          <label className={LABEL}>
            {t(
              "উদাহরণ (ইংরেজি) — প্রতি লাইনে একটি *",
              "Examples (English) — one per line *"
            )}
          </label>
          <textarea
            rows={3}
            value={examplesEn}
            onChange={(e) => setExamplesEn(e.target.value)}
            className={cn(INPUT, "resize-y leading-relaxed")}
          />
        </div>
        <div className={FIELD}>
          <label className={LABEL}>
            {t(
              "উদাহরণ (বাংলা) — প্রতি লাইনে একটি",
              "Examples (বাংলা) — one per line"
            )}
          </label>
          <textarea
            rows={3}
            value={examplesBn}
            onChange={(e) => setExamplesBn(e.target.value)}
            className={cn(INPUT, "resize-y leading-relaxed")}
          />
        </div>
        <div className={FIELD}>
          <label className={LABEL}>
            {t(
              "সাধারণ ভুল — প্রতি লাইনে একটি",
              "Common mistakes — one per line"
            )}
          </label>
          <textarea
            rows={2}
            value={mistakes}
            onChange={(e) => setMistakes(e.target.value)}
            className={cn(INPUT, "resize-y leading-relaxed")}
          />
        </div>
        <div className={FIELD}>
          <label className={LABEL}>
            {t(
              "সঠিক রূপ — প্রতি লাইনে একটি",
              "Corrections — one per line"
            )}
          </label>
          <textarea
            rows={2}
            value={corrections}
            onChange={(e) => setCorrections(e.target.value)}
            className={cn(INPUT, "resize-y leading-relaxed")}
          />
        </div>
      </div>

      {error ? (
        <p role="alert" className="text-sm text-destructive px-2 pt-2">
          {error}
        </p>
      ) : null}

      <div className="pt-4">
        <Button
          type="submit"
          disabled={saving || categories.length === 0}
          className="w-full md:w-auto md:min-w-[260px] h-12 rounded-full text-[15.5px] font-semibold gap-2 cursor-pointer"
        >
          <Send className="size-4" />
          {saving
            ? t("জমা দেওয়া হচ্ছে...", "Submitting...")
            : t("পর্যালোচনার জন্য জমা দিন", "Submit for review")}
        </Button>
      </div>
    </form>
  );
}

function MyCurriculumGrammarRuleSubmissions() {
  const t = useT();
  const [rules, setRules] = useState<RuleSubmission[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/v1/grammar/contributor/rules")
      .then(async (response) => {
        const json = await response.json();
        if (!response.ok || !json.success || !Array.isArray(json.data)) {
          throw new Error(
            messageFrom(json, "Could not load your grammar submissions.")
          );
        }
        if (!cancelled) setRules(json.data);
      })
      .catch((reason: unknown) => {
        if (!cancelled) {
          setError(
            reason instanceof Error
              ? reason.message
              : "Could not load your grammar submissions."
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div>
      <div className={SECTION_H}>
        {t("আপনার জমা দেওয়া নিয়ম", "Your grammar submissions")}
      </div>
      <section className={CARD}>
        <div className="divide-y divide-border/50">
          {error ? (
            <p role="alert" className="p-4 text-sm text-destructive">
              {error}
            </p>
          ) : loading ? (
            <p className="p-4 text-sm text-muted-foreground">
              {t("লোড হচ্ছে...", "Loading...")}
            </p>
          ) : rules.length === 0 ? (
            <div className="p-6 text-center text-sm text-muted-foreground flex flex-col items-center gap-2">
              <ListChecks className="size-5 opacity-60" />
              <span>
                {t(
                  "আপনি এখনো কোনো নিয়ম জমা দেননি।",
                  "You haven't submitted any curriculum rules yet."
                )}
              </span>
            </div>
          ) : (
            rules.map((rule) => (
              <div
                key={rule.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-[15px] text-foreground">
                    {rule.titleEn}{" "}
                    <span className="font-normal text-muted-foreground">
                      / {rule.titleBn}
                    </span>
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {rule.category.titleEn} ·{" "}
                    {new Date(rule.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <span
                  className={cn(
                    "rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold",
                    rule.status === "PENDING"
                      ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                      : rule.status === "APPROVED"
                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                        : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                  )}
                >
                  {rule.status === "PENDING"
                    ? t("অপেক্ষমাণ", "Pending")
                    : rule.status === "APPROVED"
                      ? t("অনুমোদিত", "Approved")
                      : t("প্রত্যাখ্যাত", "Rejected")}
                </span>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
