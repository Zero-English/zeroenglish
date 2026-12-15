import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getAllConversations,
  getConversationById,
  getConversationBySlug,
} from "@/services/conversation.service";
import { AdminConversationsClient } from "@/components/conversations/admin-conversations-client";
import { categoryToSlug } from "@/types/conversation";

export const dynamic = "force-dynamic";

async function findBySlugOrId(slugOrId: string) {
  const bySlug = await getConversationBySlug(slugOrId);
  if (bySlug) return bySlug;
  if (/^\d+$/.test(slugOrId)) {
    return getConversationById(parseInt(slugOrId, 10));
  }
  return null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const item = await findBySlugOrId(slug);
  return {
    title: item
      ? `Edit: ${item.english} | Conversations Admin | Zero English`
      : "Phrase Not Found | Zero English",
  };
}

export default async function AdminConversationSinglePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [item, allData] = await Promise.all([
    findBySlugOrId(slug),
    getAllConversations(),
  ]);

  if (!item) {
    notFound();
  }

  return (
    <AdminConversationsClient
      initialData={allData}
      initialMode="edit"
      initialItem={item}
      backHref={`/admin/conversations/${categoryToSlug(item.category)}`}
    />
  );
}
