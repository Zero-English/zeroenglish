import type { Metadata } from "next";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { ContributeMenuView } from "@/components/contribute/contribute-shell";

export const metadata: Metadata = {
  title: "Contribute | Zero English",
  description:
    "Submit quiz questions, vocabulary, grammar rules, writing, and conversations for Zero English.",
  alternates: { canonical: "/contribute" },
  robots: { index: false, follow: false },
};

export default async function ContributePage() {
  const session = await getServerSession(authOptions);
  return (
    <ContributeMenuView
      userId={Number(session?.user?.id ?? 0)}
      userName={session?.user?.name}
    />
  );
}
