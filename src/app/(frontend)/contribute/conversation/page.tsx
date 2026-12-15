import type { Metadata } from "next";
import { ConversationContributeFlow } from "@/components/contribute/conversation-contribute-flow";

export const metadata: Metadata = {
  title: "Contribute Conversation | Zero English",
  alternates: { canonical: "/contribute/conversation" },
  robots: { index: false, follow: false },
};

export default function ContributeConversationPage() {
  return <ConversationContributeFlow />;
}
