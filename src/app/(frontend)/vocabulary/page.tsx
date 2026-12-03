import type { Metadata } from "next";
import { VocabularyClient } from "@/components/vocabulary-client";
import { getVocabularyFacets } from "@/lib/data";

// Rendered dynamically at request time so Docker/offline builds do not require a live DB.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "English Vocabulary List by CEFR Level | Zero English",
  description:
    "Browse the full English word list with Bangla meanings, grouped by CEFR level and topic. Mark words as learned or still learning, and follow your progress across A1 to C1.",
  alternates: { canonical: "/vocabulary" },
};

export default async function VocabularyPage() {
  const facets = await getVocabularyFacets();

  return (
    <VocabularyClient
      serverMode={true}
      facets={facets}
    />
  );
}
