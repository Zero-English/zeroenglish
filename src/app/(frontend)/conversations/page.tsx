import type { Metadata } from "next";
import { getAllConversations } from "@/services/conversation.service";
import { ConversationsClient } from "@/components/conversations/conversations-client";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Everyday English Conversations | Zero English",
  description:
    "Practice everyday English conversations with Bangla meaning, pronunciation, natural replies, and usage notes.",
  alternates: {
    canonical: "/conversations",
  },
};

export default async function ConversationsPage() {
  const data = await getAllConversations();
  return <ConversationsClient initialData={data} />;
}
