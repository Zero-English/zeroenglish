"use client";

import { useT } from "@/components/language-provider";
import { QuizContributeFlow } from "./quiz-contribute-flow";
import { VocabularyContributeFlow } from "./vocabulary-contribute-flow";
import { GrammarCurriculumContributeFlow } from "./grammar-curriculum-contribute";
import { WrittenContributeFlow } from "./written-contribute-flow";

export function QuizSubPageView() {
  return <QuizContributeFlow />;
}

export function VocabularySubPageView() {
  return <VocabularyContributeFlow />;
}

export function GrammarSubPageView() {
  return <GrammarCurriculumContributeFlow />;
}

export function WrittenSubPageView() {
  return <WrittenContributeFlow />;
}

export function GuidelinesSubPageView() {
  const t = useT();
  const blocks = [
    {
      heading: t("সাধারণ মানদণ্ড", "General Quality"),
      en: "Write for real learners. Use natural, correct English, clear Bangla meanings, and one clear idea per item. Check spelling before you submit.",
      bn: "আসল শিক্ষার্থীদের জন্য লিখুন। স্বাভাবিক ও সঠিক ইংরেজি, পরিষ্কার বাংলা অর্থ ব্যবহার করুন এবং প্রতিটি আইটেমে একটি স্পষ্ট ধারণা রাখুন। জমা দেওয়ার আগে বানান যাচাই করুন।",
    },
    {
      heading: t("শব্দভাণ্ডার", "Vocabulary"),
      en: "Add at least one Bangla meaning, the correct level (A1–C2), part of speech, and a real example sentence. Avoid rare words learners will never use.",
      bn: "কমপক্ষে একটি বাংলা অর্থ, সঠিক লেভেল (A1–C2), parts of speech এবং বাস্তব উদাহরণ বাক্য দিন। শিক্ষার্থীরা ব্যবহার করবে না এমন দুর্লভ শব্দ এড়িয়ে চলুন।",
    },
    {
      heading: t("কুইজ", "Quiz"),
      en: "Every question needs at least 2 options and one clearly correct answer. Add an explanation whenever the answer could confuse a learner.",
      bn: "প্রতিটি প্রশ্নে কমপক্ষে ২টি অপশন ও একটি স্পষ্ট সঠিক উত্তর থাকতে হবে। উত্তর বিভ্রান্তিকর হতে পারে মনে হলে ব্যাখ্যা যোগ করুন।",
    },
    {
      heading: t("গ্রামার", "Grammar"),
      en: "Keep rules short, give the formula or pattern first, then examples. Always pair a common mistake with its correction.",
      bn: "নিয়ম ছোট রাখুন, আগে ফর্মুলা বা প্যাটার্ন দিন, তারপর উদাহরণ। সাধারণ ভুলের পাশাপাশি তার সঠিক রূপ অবশ্যই দিন।",
    },
    {
      heading: t("রাইটিং", "Written"),
      en: "Write in Markdown. Fill the Easy level first in both languages; Medium and Hard should add depth, not just length.",
      bn: "Markdown-এ লিখুন। আগে দুই ভাষায় Easy লেভেল পূরণ করুন; Medium ও Hard-এ শুধু দৈর্ঘ্য নয়, গভীরতা বাড়ান।",
    },
    {
      heading: t("কনভারসেশন", "Conversation"),
      en: "Use phrases people actually say. Add 1–3 natural replies, an honest usage note, and an avoid note whenever a phrase is casual or informal.",
      bn: "মানুষ সত্যিই বলে এমন বাক্য ব্যবহার করুন। ১–৩টি স্বাভাবিক রিপ্লাই, সৎ usage note এবং বাক্যটি casual হলে avoid note দিন।",
    },
    {
      heading: t("রিভিউ প্রক্রিয়া", "Review Process"),
      en: "Submissions start as Pending. A reviewer checks accuracy and clarity; approved items go live. Rejected or pending items can be edited in My Submissions.",
      bn: "সাবমিশন প্রথমে Pending থাকে। রিভিউয়ার সঠিকতা ও স্পষ্টতা যাচাই করেন; অনুমোদিত আইটেম লাইভ হয়। My Submissions-এ গিয়ে যেকোনো সময় এডিট করতে পারবেন।",
    },
    {
      heading: t("যে কারণে বাতিল হয়", "What Gets Rejected"),
      en: "Copied content, wrong translations, offensive language, personal information, and items with missing required fields are rejected.",
      bn: "কপি করা কনটেন্ট, ভুল অনুবাদ, আপত্তিকর ভাষা, ব্যক্তিগত তথ্য এবং প্রয়োজনীয় ফিল্ড ফাঁকা থাকলে সাবমিশন প্রত্যাখ্যাত হয়।",
    },
  ];

  return (
    <div className="space-y-5">
      {blocks.map((block) => (
        <div key={block.heading}>
          <div className="text-[12.5px] font-semibold uppercase tracking-[0.05em] text-muted-foreground mx-4 mb-2">
            {block.heading}
          </div>
          <div className="rounded-[20px] bg-card border border-border/60 shadow-[0_1px_2px_rgba(16,24,40,0.04)] px-4 py-3.5 text-[15px] leading-relaxed space-y-2">
            <p className="text-foreground">{block.en}</p>
            <p className="text-muted-foreground">{block.bn}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
