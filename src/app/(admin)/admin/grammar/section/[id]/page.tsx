"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function SectionDeprecatedPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/admin/grammar?tab=categories");
  }, [router]);

  return (
    <div className="p-12 text-center space-y-4">
      <h2 className="text-xl font-bold">Sections Deprecated</h2>
      <p className="text-sm text-muted-foreground">
        The grammar architecture has been streamlined into Categories and Lessons. Redirecting to categories...
      </p>
      <Link href="/admin/grammar?tab=categories">
        <Button>Back to Grammar Admin</Button>
      </Link>
    </div>
  );
}
