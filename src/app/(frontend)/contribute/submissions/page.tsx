import type { Metadata } from "next";
import { SubmissionsSubPageView } from "@/components/contribute/submissions-subpage-view";

export const metadata: Metadata = {
  title: "My Submissions | Zero English",
  alternates: { canonical: "/contribute/submissions" },
  robots: { index: false, follow: false },
};

export default function ContributeSubmissionsPage() {
  return <SubmissionsSubPageView />;
}
