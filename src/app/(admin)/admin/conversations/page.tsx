import type { Metadata } from "next";
import { getAllConversations } from "@/services/conversation.service";
import { AdminConversationsClient } from "@/components/conversations/admin-conversations-client";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Conversations Admin | Zero English",
  description: "Manage everyday English conversation phrases, replies, and usage notes.",
};

export default async function AdminConversationsPage() {
  const data = await getAllConversations();
  return <AdminConversationsClient initialData={data} />;
}
