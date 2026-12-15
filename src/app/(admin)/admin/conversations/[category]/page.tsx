import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getAllConversations,
  getConversationsByCategoryParam,
} from "@/services/conversation.service";
import { AdminConversationsClient } from "@/components/conversations/admin-conversations-client";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category } = await params;
  const { categoryName } = await getConversationsByCategoryParam(category);
  return {
    title: categoryName
      ? `${categoryName} | Conversations Admin | Zero English`
      : "Category Not Found | Zero English",
  };
}

export default async function AdminConversationCategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  const [{ categoryName }, allData] = await Promise.all([
    getConversationsByCategoryParam(category),
    getAllConversations(),
  ]);

  if (!categoryName) {
    notFound();
  }

  const lower = decodeURIComponent(category).trim().toLowerCase();
  const isCommon = lower === "common" || lower === "common-phrases";

  return (
    <AdminConversationsClient
      initialData={allData}
      initialCategory={isCommon ? "__common__" : categoryName}
      initialCategoryLabel={categoryName}
      initialMode="home"
    />
  );
}
