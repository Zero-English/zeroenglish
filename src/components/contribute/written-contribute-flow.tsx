"use client";

import { useEffect, useState } from "react";
import { Send } from "lucide-react";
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

type WrittenType = {
  id: number;
  name: string;
};

type LevelKey = "Easy" | "Medium" | "Hard";
type LangKey = "En" | "Bn";

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderMarkdownPreview(md: string): string {
  if (!md.trim()) {
    return '<p class="text-muted-foreground">Nothing to preview yet.</p>';
  }
  let html = escapeHtml(md);
  html = html
    .replace(/^### (.*)$/gm, '<h3 class="text-base font-bold mt-3 mb-1">$1</h3>')
    .replace(/^## (.*)$/gm, '<h2 class="text-lg font-bold mt-3 mb-1">$1</h2>')
    .replace(/^# (.*)$/gm, '<h1 class="text-xl font-bold mt-3 mb-1">$1</h1>');
  html = html
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>");
  html = html
    .split(/\n{2,}/)
    .map((block) => {
      if (/^<h[1-3]/.test(block.trim())) return block;
      const lines = block.split("\n");
      const isList = lines.every((l) => /^- /.test(l.trim()));
      if (isList) {
        return (
          '<ul class="list-disc pl-5 space-y-1">' +
          lines
            .map((l) => `<li>${l.trim().replace(/^- /, "")}</li>`)
            .join("") +
          "</ul>"
        );
      }
      return `<p class="mb-2 last:mb-0">${lines.join("<br/>")}</p>`;
    })
    .join("");
  return html;
}

export function WrittenContributeFlow() {
  const t = useT();
  const [types, setTypes] = useState<WrittenType[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const [titleEn, setTitleEn] = useState("");
  const [titleBn, setTitleBn] = useState("");
  const [writtenTypeId, setWrittenTypeId] = useState<number>(0);
  const [keywords, setKeywords] = useState("");

  const [level, setLevel] = useState<LevelKey>("Easy");
  const [lang, setLang] = useState<LangKey>("En");
  const [editorTab, setEditorTab] = useState<"write" | "preview">("write");

  const [contents, setContents] = useState<Record<string, string>>({
    EnEasy: "",
    EnMedium: "",
    EnHard: "",
    BnEasy: "",
    BnMedium: "",
    BnHard: "",
  });

  useEffect(() => {
    fetch("/api/v1/written/types")
      .then((res) => res.json())
      .then((json) => {
        if (json.success && Array.isArray(json.data)) {
          setTypes(json.data);
          if (json.data.length > 0) {
            setWrittenTypeId(json.data[0].id);
          }
        }
      })
      .catch(console.error);
  }, []);

  const currentKey = `${lang}${level}`;
  const currentValue = contents[currentKey] ?? "";

  function setCurrentValue(val: string) {
    setContents((prev) => ({ ...prev, [currentKey]: val }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!titleEn.trim() || !titleBn.trim()) {
      toast.error(
        t(
          "অনুগ্রহ করে ইংরেজি ও বাংলা শিরোনাম পূরণ করুন",
          "Please enter both English and Bangla titles"
        )
      );
      return;
    }
    if (!writtenTypeId) {
      toast.error(
        t("একটি লেখার ধরণ নির্বাচন করুন", "Please select a writing type")
      );
      return;
    }

    const hasAnyContent = Object.values(contents).some((c) => c.trim());
    if (!hasAnyContent) {
      toast.error(
        t(
          "অনুগ্রহ করে অন্তত একটি লেভেলে কনটেন্ট লিখুন",
          "Please provide markdown content for at least one difficulty tier"
        )
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/v1/written", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          titleEn: titleEn.trim(),
          titleBn: titleBn.trim(),
          writtenTypeId,
          keywords: keywords
            .split(",")
            .map((k) => k.trim())
            .filter(Boolean),
          contentEnEasy: contents.EnEasy,
          contentEnMedium: contents.EnMedium,
          contentEnHard: contents.EnHard,
          contentBnEasy: contents.BnEasy,
          contentBnMedium: contents.BnMedium,
          contentBnHard: contents.BnHard,
        }),
      });
      const json = await res.json();
      if (!json.success) {
        toast.error(json.message || "Failed to submit content");
        return;
      }

      toast.success(
        t(
          "আপনার কনটেন্ট পর্যালোচনার জন্য জমা দেওয়া হয়েছে!",
          "Your written content has been submitted for review!"
        )
      );

      setTitleEn("");
      setTitleBn("");
      setKeywords("");
      setContents({
        EnEasy: "",
        EnMedium: "",
        EnHard: "",
        BnEasy: "",
        BnMedium: "",
        BnHard: "",
      });
    } catch {
      toast.error("Failed to submit written content");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-1">
      <div className={cn(SECTION_H, "mt-1")}>{t("শিরোনাম", "Title")}</div>
      <div className={CARD}>
        <div className={FIELD}>
          <label className={LABEL}>
            {t("শিরোনাম (ইংরেজি) *", "Title (English) *")}
          </label>
          <input
            type="text"
            value={titleEn}
            onChange={(e) => setTitleEn(e.target.value)}
            placeholder="e.g. My Village"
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
          <label className={LABEL}>
            {t("রাইটিংয়ের ধরন", "Written type")}
          </label>
          <select
            value={writtenTypeId || ""}
            onChange={(e) => setWrittenTypeId(Number(e.target.value))}
            className={cn(INPUT, "cursor-pointer")}
          >
            {types.length === 0 ? (
              <option value="" className="bg-card">
                {t("লোড হচ্ছে...", "Loading...")}
              </option>
            ) : (
              types.map((item) => (
                <option key={item.id} value={item.id} className="bg-card">
                  {item.name}
                </option>
              ))
            )}
          </select>
        </div>

        <div className={FIELD}>
          <label className={LABEL}>
            {t("কীওয়ার্ড (কমা দিয়ে আলাদা)", "Keywords (comma separated)")}
          </label>
          <input
            type="text"
            value={keywords}
            onChange={(e) => setKeywords(e.target.value)}
            placeholder="village, life"
            className={INPUT}
          />
        </div>
      </div>

      <div className={SECTION_H}>
        {t("কনটেন্ট · Markdown", "Content · Markdown")}
      </div>

      <div className="grid gap-2 mb-3">
        <div className="grid grid-cols-3 gap-0.5 rounded-[11px] bg-muted p-0.5 border border-border/50">
          {(["Easy", "Medium", "Hard"] as LevelKey[]).map((lv) => (
            <button
              key={lv}
              type="button"
              onClick={() => setLevel(lv)}
              className={cn(
                "min-h-[36px] rounded-[9px] text-[13.5px] font-medium transition-all cursor-pointer",
                level === lv
                  ? "bg-card text-foreground font-semibold shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {lv}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-0.5 rounded-[11px] bg-muted p-0.5 border border-border/50">
          {(
            [
              { key: "En", label: "English" },
              { key: "Bn", label: "বাংলা" },
            ] as { key: LangKey; label: string }[]
          ).map((lg) => (
            <button
              key={lg.key}
              type="button"
              onClick={() => setLang(lg.key)}
              className={cn(
                "min-h-[36px] rounded-[9px] text-[13.5px] font-medium transition-all cursor-pointer",
                lang === lg.key
                  ? "bg-card text-foreground font-semibold shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {lg.label}
            </button>
          ))}
        </div>
      </div>

      <div className={CARD}>
        <div className={FIELD}>
          <div className="flex items-center justify-between mb-2">
            <label className="text-[12.5px] font-medium text-muted-foreground">
              {lang === "En" ? "English" : "বাংলা"} · {level}
            </label>
            <div className="grid grid-cols-2 gap-0.5 rounded-[9px] bg-muted p-0.5">
              <button
                type="button"
                onClick={() => setEditorTab("write")}
                className={cn(
                  "px-3 py-1 rounded-[7px] text-xs font-medium cursor-pointer transition-all",
                  editorTab === "write"
                    ? "bg-card text-foreground font-semibold shadow-xs"
                    : "text-muted-foreground"
                )}
              >
                {t("লিখুন", "Write")}
              </button>
              <button
                type="button"
                onClick={() => setEditorTab("preview")}
                className={cn(
                  "px-3 py-1 rounded-[7px] text-xs font-medium cursor-pointer transition-all",
                  editorTab === "preview"
                    ? "bg-card text-foreground font-semibold shadow-xs"
                    : "text-muted-foreground"
                )}
              >
                {t("প্রিভিউ", "Preview")}
              </button>
            </div>
          </div>

          {editorTab === "write" ? (
            <textarea
              rows={9}
              value={currentValue}
              onChange={(e) => setCurrentValue(e.target.value)}
              placeholder={t(
                "Markdown-এ লিখুন — # heading, **bold**, - list",
                "Write in Markdown — # heading, **bold**, - list"
              )}
              className={cn(INPUT, "resize-y leading-relaxed")}
            />
          ) : (
            <div
              className="rounded-xl bg-muted/40 p-4 text-[15px] leading-relaxed min-h-[200px]"
              dangerouslySetInnerHTML={{
                __html: renderMarkdownPreview(currentValue),
              }}
            />
          )}
        </div>
      </div>

      <div className="pt-4">
        <Button
          type="submit"
          disabled={submitting}
          className="w-full md:w-auto md:min-w-[260px] h-12 rounded-full text-[15.5px] font-semibold gap-2 cursor-pointer"
        >
          <Send className="size-4" />
          {submitting
            ? t("জমা দেওয়া হচ্ছে...", "Submitting...")
            : t("পর্যালোচনার জন্য জমা দিন", "Submit for review")}
        </Button>
      </div>
    </form>
  );
}
