import type { Metadata } from "next";
import { getAllConversations } from "@/services/conversation.service";
import { AdminConversationsClient } from "@/components/conversations/admin-conversations-client";
import { categoryToSlug } from "@/types/conversation";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Add Phrase | Conversations Admin | Zero English",
};

export default async function AdminNewConversationPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; common?: string }>;
}) {
  const sp = await searchParams;
  const data = await getAllConversations();

  let initialCategory = "__all__";
  let backHref = "/admin/conversations";

  if (sp.common === "true") {
    initialCategory = "__common__";
    backHref = "/admin/conversations/common";
  } else if (sp.category) {
    initialCategory = sp.category;
    backHref = `/admin/conversations/${categoryToSlug(sp.category)}`;
  }

  return (
    <AdminConversationsClient
      initialData={data}
      initialCategory={initialCategory}
      initialMode="new"
      backHref={backHref}
    />
  );
}
