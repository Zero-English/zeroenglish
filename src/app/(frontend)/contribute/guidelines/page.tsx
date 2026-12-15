import type { Metadata } from "next";
import { GuidelinesSubPageView } from "@/components/contribute/subpage-views";

export const metadata: Metadata = {
  title: "Contribute Guidelines | Zero English",
  alternates: { canonical: "/contribute/guidelines" },
  robots: { index: false, follow: false },
};

export default function ContributeGuidelinesPage() {
  return <GuidelinesSubPageView />;
}
