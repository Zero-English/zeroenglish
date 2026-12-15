import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import {
  getConversationBySlug,
  getConversationsFiltered,
  getUserConversationState,
} from "@/services/conversation.service";
import { ConversationDetailView } from "@/components/conversations/conversation-detail-view";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const item = await getConversationBySlug(slug);
  if (!item) {
    return { title: "Phrase Not Found | Zero English" };
  }
  return {
    title: `${item.english} | Conversations | Zero English`,
    description: `${item.bangla} (${item.pronunciation}) — ${item.usageNote}`,
  };
}

export default async function ConversationSlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const item = await getConversationBySlug(slug);

  if (!item) {
    notFound();
  }

  const [siblings, session] = await Promise.all([
    getConversationsFiltered({ category: item.category }),
    getServerSession(authOptions),
  ]);

  const userId = session?.user?.id ? Number(session.user.id) : null;
  const userState =
    userId && !Number.isNaN(userId)
      ? await getUserConversationState(userId, item.id)
      : { isBookmarked: false, isLearned: false };

  const idx = siblings.findIndex((x) => x.id === item.id);
  const prevSlug = idx > 0 ? siblings[idx - 1].slug : null;
  const nextSlug = idx >= 0 && idx < siblings.length - 1 ? siblings[idx + 1].slug : null;

  return (
    <ConversationDetailView
      item={item}
      prevSlug={prevSlug}
      nextSlug={nextSlug}
      initialBookmarked={userState.isBookmarked}
      initialLearned={userState.isLearned}
      isAuthenticated={Boolean(userId)}
    />
  );
}
