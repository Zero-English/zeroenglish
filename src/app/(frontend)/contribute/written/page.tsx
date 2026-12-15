import type { Metadata } from "next";
import { WrittenSubPageView } from "@/components/contribute/subpage-views";

export const metadata: Metadata = {
  title: "Contribute Written | Zero English",
  alternates: { canonical: "/contribute/written" },
  robots: { index: false, follow: false },
};

export default function ContributeWrittenPage() {
  return <WrittenSubPageView />;
}
