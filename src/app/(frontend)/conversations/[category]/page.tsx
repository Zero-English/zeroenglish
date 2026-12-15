import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getConversationsByCategoryParam } from "@/services/conversation.service";
import { ConversationCategoryView } from "@/components/conversations/conversation-category-view";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category } = await params;
  const { categoryName } = await getConversationsByCategoryParam(category);
  if (!categoryName) {
    return { title: "Category Not Found | Zero English" };
  }
  return {
    title: `${categoryName} | Conversations | Zero English`,
    description: `Everyday English conversation phrases in ${categoryName} with Bangla meanings and replies.`,
  };
}

export default async function ConversationCategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  const { categoryName, items } = await getConversationsByCategoryParam(category);

  if (!categoryName) {
    notFound();
  }

  return <ConversationCategoryView categoryName={categoryName} items={items} />;
}
