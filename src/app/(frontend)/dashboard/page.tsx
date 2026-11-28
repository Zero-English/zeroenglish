import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getLevelStats } from "@/lib/data";
import { Dashboard } from "@/components/dashboard/dashboard";
import { getPublishedBlogsByPage } from "@/services/blog.service";
import { getLeaderboard } from "@/services/user.service";
import { getCombinedExamResultsByUser } from "@/services/quiz-result.service";

export const metadata: Metadata = {
  title: "Dashboard",
  description:
    "Your personalized Zero English dashboard with daily goals, progress and activity.",
  robots: { index: false, follow: false },
};

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    redirect("/join");
  }

  const userId = Number(session.user.id);

  const [levelStats, postsResult, leaderboardResult, quizResults] =
    await Promise.all([
      getLevelStats(),
      getPublishedBlogsByPage(1, 3),
      getLeaderboard(),
      Number.isFinite(userId)
        ? getCombinedExamResultsByUser(userId)
        : Promise.resolve({ data: null, success: false }),
    ]);

  const posts = (
    postsResult.success && postsResult.data ? postsResult.data : []
  ).map((blog) => ({
    slug: blog.slug,
    titleBn: blog.titleBn,
    titleEn: blog.titleEn,
    descriptionBn: blog.descriptionBn,
    descriptionEn: blog.descriptionEn,
    imageUrl: blog.featuredMedia?.url ?? null,
    imageAlt:
      blog.featuredMedia?.altText || blog.featuredMedia?.name || null,
    createdAt: blog.createdAt.toISOString(),
  }));

  const recentResults = (
    quizResults?.success && Array.isArray(quizResults?.data)
      ? quizResults.data.slice(0, 5)
      : []
  ).map((r) => ({
    id: r.id,
    title: r.title || r.quizType?.name || "অনুশীলন",
    scoreInPercent: r.scoreInPercent ?? 0,
    createdAt: r.createdAt.toISOString(),
    mode: r.mode,
  }));

  const leaderboard = (
    leaderboardResult?.success && Array.isArray(leaderboardResult?.data)
      ? leaderboardResult.data
      : []
  ).map((u) => ({
    id: u.id,
    name: u.name || u.user_name || "Learner",
    xp: Math.max(u.lastWeekAvg * 10, u.allTimeAvg * 10, 600),
  }));

  return (
    <Dashboard
      levelStats={levelStats}
      posts={posts}
      recentResults={recentResults}
      leaderboard={leaderboard}
      currentUserId={userId}
      currentUserName={session.user.name || undefined}
    />
  );
}
