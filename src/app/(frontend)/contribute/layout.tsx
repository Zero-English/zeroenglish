import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { ContributeShell } from "@/components/contribute/contribute-shell";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contribute | Zero English",
  description:
    "Submit quiz questions, vocabulary, grammar rules, writing, and conversations for Zero English.",
  robots: { index: false, follow: false },
};

export default async function ContributeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);
  const role = session?.user?.role;

  if (!session?.user?.id) {
    redirect("/join");
  }

  if (role !== "admin" && role !== "contributor") {
    redirect("/");
  }

  return (
    <ContributeShell
      userId={Number(session.user.id)}
      userName={session.user.name}
    >
      {children}
    </ContributeShell>
  );
}
