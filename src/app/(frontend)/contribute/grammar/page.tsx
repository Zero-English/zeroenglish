import type { Metadata } from "next";
import { GrammarSubPageView } from "@/components/contribute/subpage-views";

export const metadata: Metadata = {
  title: "Contribute Grammar | Zero English",
  alternates: { canonical: "/contribute/grammar" },
  robots: { index: false, follow: false },
};

export default function ContributeGrammarPage() {
  return <GrammarSubPageView />;
}
