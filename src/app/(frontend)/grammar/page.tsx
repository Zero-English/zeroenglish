import type { Metadata } from "next";
import { GrammarHomeView } from "@/components/grammar/grammar-home-view";

export const metadata: Metadata = {
  title: "English Grammar for Everyday Conversation | Zero English",
  description:
    "Practical English grammar for everyday conversation — no heavy textbook rules. 18 bite-sized lessons with sentence patterns, common mistakes, and real-life practice quizzes.",
  alternates: {
    canonical: "/grammar",
  },
};

export default function GrammarPage() {
  return <GrammarHomeView />;
}
