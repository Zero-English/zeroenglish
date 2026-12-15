import type { Metadata } from "next";
import { QuizSubPageView } from "@/components/contribute/subpage-views";

export const metadata: Metadata = {
  title: "Contribute Quiz | Zero English",
  alternates: { canonical: "/contribute/quiz" },
  robots: { index: false, follow: false },
};

export default function ContributeQuizPage() {
  return <QuizSubPageView />;
}
