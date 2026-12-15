import type { Metadata } from "next";
import { VocabularySubPageView } from "@/components/contribute/subpage-views";

export const metadata: Metadata = {
  title: "Contribute Vocabulary | Zero English",
  alternates: { canonical: "/contribute/vocabulary" },
  robots: { index: false, follow: false },
};

export default function ContributeVocabularyPage() {
  return <VocabularySubPageView />;
}
