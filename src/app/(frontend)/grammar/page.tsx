import type { Metadata } from "next";
import { GrammarHomeView } from "@/components/grammar/grammar-home-view";
import { getAllGrammarDbData } from "@/services/grammar.service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "English Grammar for Everyday Conversation | Zero English",
  description:
    "Practical English grammar for everyday conversation — no heavy textbook rules. 18 bite-sized lessons with sentence patterns, common mistakes, and real-life practice quizzes.",
  alternates: {
    canonical: "/grammar",
  },
};

export default async function GrammarPage() {
  const data = await getAllGrammarDbData();
  const safeData = data || {
    categories: [],
    catLessons: {},
    lessons: [],
  };

  return <GrammarHomeView data={safeData} />;
}
