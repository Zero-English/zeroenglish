import type { Metadata } from "next";
import { QueueSubPageView } from "@/components/contribute/queue-subpage-view";

export const metadata: Metadata = {
  title: "Review Queue | Zero English",
  alternates: { canonical: "/contribute/queue" },
  robots: { index: false, follow: false },
};

export default function ContributeQueuePage() {
  return <QueueSubPageView />;
}
