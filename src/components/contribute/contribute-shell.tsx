"use client";

import Link from "next/link";
import {
  Award,
  BookOpen,
  BookOpenCheck,
  Brain,
  ChevronRight,
  HelpCircle,
  ListChecks,
  MessageSquare,
  SquarePen,
} from "lucide-react";
import { useT } from "@/components/language-provider";
import { ContributorCertificateModal } from "@/components/template-engine/contributor-certificate-modal";
import { cn } from "@/lib/utils";
import { useContributeQueueStore } from "./contribute-queue-store";

export interface ContributeNavItem {
  id: string;
  href: string;
  titleEn: string;
  titleBn: string;
  descEn: string;
  descBn: string;
  icon: React.ComponentType<{ className?: string }>;
  iconClassName: string;
}

export const CONTRIBUTE_NAV_ITEMS: ContributeNavItem[] = [
  {
    id: "quiz",
    href: "/contribute/quiz",
    titleEn: "Quiz",
    titleBn: "কুইজ",
    descEn: "Create quiz questions",
    descBn: "কুইজ প্রশ্ন তৈরি করুন",
    icon: Brain,
    iconClassName: "bg-violet-500/15 text-violet-600 dark:text-violet-400",
  },
  {
    id: "vocabulary",
    href: "/contribute/vocabulary",
    titleEn: "Vocabulary",
    titleBn: "শব্দভাণ্ডার",
    descEn: "Add new words",
    descBn: "নতুন শব্দ যোগ করুন",
    icon: BookOpen,
    iconClassName: "bg-sky-500/15 text-sky-600 dark:text-sky-400",
  },
  {
    id: "grammar",
    href: "/contribute/grammar",
    titleEn: "Grammar",
    titleBn: "গ্রামার",
    descEn: "Add grammar lessons & rules",
    descBn: "গ্রামার লেসন / রুল যোগ করুন",
    icon: BookOpenCheck,
    iconClassName: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
  },
  {
    id: "written",
    href: "/contribute/written",
    titleEn: "Written",
    titleBn: "রাইটিং",
    descEn: "Write paragraphs, essays & letters",
    descBn: "প্যারাগ্রাফ, এসে, লেটার লিখুন",
    icon: SquarePen,
    iconClassName: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
  },
  {
    id: "conversation",
    href: "/contribute/conversation",
    titleEn: "Conversation",
    titleBn: "কনভারসেশন",
    descEn: "Add everyday conversation phrases",
    descBn: "কথোপকথনের বাক্য যোগ করুন",
    icon: MessageSquare,
    iconClassName: "bg-rose-500/15 text-rose-600 dark:text-rose-400",
  },
  {
    id: "submissions",
    href: "/contribute/submissions",
    titleEn: "My Submissions",
    titleBn: "আমার সাবমিশন",
    descEn: "Your submissions & review status",
    descBn: "আপনার সব সাবমিশন ও স্ট্যাটাস",
    icon: ListChecks,
    iconClassName: "bg-indigo-500/15 text-indigo-600 dark:text-indigo-400",
  },
  {
    id: "guidelines",
    href: "/contribute/guidelines",
    titleEn: "Guidelines",
    titleBn: "গাইডলাইন",
    descEn: "Rules & quality guidelines",
    descBn: "নিয়ম ও গাইডলাইন",
    icon: HelpCircle,
    iconClassName: "bg-teal-500/15 text-teal-600 dark:text-teal-400",
  },
];

export function ContributeShell({
  children,
}: {
  userId?: number;
  userName?: string | null;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-[480px] md:max-w-[920px] lg:max-w-[1080px] px-4 md:px-9 lg:px-11 pt-2 pb-4">
      {children}
    </div>
  );
}

export function ContributeMenuView({
  userId,
  userName,
}: {
  userId: number;
  userName?: string | null;
}) {
  const t = useT();
  const queueCount = useContributeQueueStore((s) => s.items.length);

  return (
    <div className="w-full">
      <div className="text-[12.5px] font-semibold uppercase tracking-[0.05em] text-muted-foreground mx-4 mt-2 mb-2">
        {t("সেকশনসমূহ", "Sections")}
      </div>

      <div className="rounded-[20px] bg-card border border-border/60 shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden divide-y divide-border/50">
        {CONTRIBUTE_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.id}
              href={item.href}
              className="flex items-center gap-3 px-4 py-3 min-h-[56px] w-full text-left transition-colors hover:bg-muted/50 active:bg-muted"
            >
              <span
                className={cn(
                  "flex size-[34px] shrink-0 items-center justify-center rounded-[9px]",
                  item.iconClassName
                )}
              >
                <Icon className="size-[18px]" />
              </span>
              <span className="flex-1 min-w-0">
                <span className="block text-[15.5px] font-semibold leading-snug text-foreground">
                  {t(item.titleBn, item.titleEn)}
                </span>
                <span className="block text-[13px] text-muted-foreground truncate mt-0.5">
                  {t(item.descBn, item.descEn)}
                </span>
              </span>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground/60" />
            </Link>
          );
        })}
      </div>

      <div className="text-[12.5px] font-semibold uppercase tracking-[0.05em] text-muted-foreground mx-4 mt-6 mb-2">
        {t("রিভিউ", "Review")}
      </div>

      <div className="rounded-[20px] bg-card border border-border/60 shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden">
        <Link
          href="/contribute/queue"
          className="flex items-center gap-3 px-4 py-3 min-h-[56px] w-full text-left transition-colors hover:bg-muted/50 active:bg-muted"
        >
          <span className="flex size-[34px] shrink-0 items-center justify-center rounded-[9px] bg-orange-500/15 text-orange-600 dark:text-orange-400">
            <ListChecks className="size-[18px]" />
          </span>
          <span className="flex-1 min-w-0">
            <span className="block text-[15.5px] font-semibold leading-snug text-foreground">
              {t("রিভিউ কিউ", "Review Queue")}
            </span>
            <span className="block text-[13px] text-muted-foreground truncate mt-0.5">
              {queueCount > 0
                ? t(
                    `ড্রাফট রিভিউ করুন · ${queueCount}টি আইটেম`,
                    `Review drafts · ${queueCount} queued`
                  )
                : t(
                    "ড্রাফট রিভিউ করে একসাথে সাবমিট করুন",
                    "Review drafts and submit together"
                  )}
            </span>
          </span>
          <span
            className={cn(
              "inline-flex items-center justify-center min-w-[26px] h-[26px] px-2 rounded-full text-[13px] font-bold shrink-0",
              queueCount > 0
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground"
            )}
          >
            {queueCount}
          </span>
          <ChevronRight className="size-4 shrink-0 text-muted-foreground/60" />
        </Link>
      </div>

      <div className="text-[12.5px] font-semibold uppercase tracking-[0.05em] text-muted-foreground mx-4 mt-6 mb-2">
        {t("কন্ট্রিবিউটর", "Contributor")}
      </div>

      <div className="rounded-[20px] bg-card border border-border/60 shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden">
        <ContributorCertificateModal
          userId={userId}
          userName={userName}
          trigger={
            <button
              type="button"
              className="flex items-center gap-3 px-4 py-3 min-h-[56px] w-full text-left transition-colors hover:bg-muted/50 active:bg-muted cursor-pointer"
            >
              <span className="flex size-[34px] shrink-0 items-center justify-center rounded-[9px] bg-yellow-500/15 text-yellow-600 dark:text-yellow-400">
                <Award className="size-[18px]" />
              </span>
              <span className="flex-1 min-w-0">
                <span className="block text-[15.5px] font-medium leading-snug text-foreground">
                  {t("কন্ট্রিবিউটর সার্টিফিকেট", "Contributor Certificate")}
                </span>
                <span className="block text-[13px] text-muted-foreground truncate mt-0.5">
                  {t("সার্টিফিকেট দেখুন", "View your certificate")}
                </span>
              </span>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground/60" />
            </button>
          }
        />
      </div>
    </div>
  );
}
