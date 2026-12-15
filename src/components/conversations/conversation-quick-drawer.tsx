"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { ArrowRight, Bookmark, Check, Volume2 } from "lucide-react";
import { toast } from "sonner";
import type { ConversationItem } from "@/types/conversation";
import { useSpeak } from "@/lib/use-speak";
import {
  Drawer,
  DrawerContent,
  DrawerTitle,
} from "@/components/ui/drawer";
import { cn } from "@/lib/utils";

const BOOKMARKS_KEY = "zeroenglish_conv_bookmarks";
const LEARNED_KEY = "zeroenglish_conv_learned";

export function ConversationQuickDrawer({
  item,
  open,
  onOpenChange,
}: {
  item: ConversationItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const speak = useSpeak();
  const { status } = useSession();
  const isLoggedIn = status === "authenticated";

  const [isBookmarked, setIsBookmarked] = useState(false);
  const [isLearned, setIsLearned] = useState(false);
  const [pendingBookmark, setPendingBookmark] = useState(false);
  const [pendingLearned, setPendingLearned] = useState(false);

  useEffect(() => {
    if (!open || !item) return;
    let cancelled = false;

    if (isLoggedIn) {
      fetch(`/api/v1/conversations/${item.slug}/state`)
        .then((r) => r.json())
        .then((json) => {
          if (!cancelled && json?.success) {
            setIsBookmarked(Boolean(json.isBookmarked));
            setIsLearned(Boolean(json.isLearned));
          }
        })
        .catch(() => {});
    } else {
      const t = setTimeout(() => {
        try {
          const bm = localStorage.getItem(BOOKMARKS_KEY);
          const bmMap = bm ? JSON.parse(bm) : {};
          const ln = localStorage.getItem(LEARNED_KEY);
          const lnMap = ln ? JSON.parse(ln) : {};
          if (!cancelled) {
            setIsBookmarked(Boolean(bmMap[item.id]));
            setIsLearned(Boolean(lnMap[item.id]));
          }
        } catch {
          // ignore storage errors
        }
      }, 0);
      return () => {
        cancelled = true;
        clearTimeout(t);
      };
    }

    return () => {
      cancelled = true;
    };
  }, [open, item, isLoggedIn]);

  if (!item) return null;

  const toggleBookmark = async () => {
    if (pendingBookmark) return;
    const next = !isBookmarked;
    setIsBookmarked(next);

    if (!isLoggedIn) {
      try {
        const raw = localStorage.getItem(BOOKMARKS_KEY);
        const map = raw ? JSON.parse(raw) : {};
        map[item.id] = next;
        localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(map));
      } catch {
        // ignore
      }
      return;
    }

    setPendingBookmark(true);
    try {
      const res = await fetch(`/api/v1/conversations/${item.slug}/bookmark`, {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to update bookmark");
      }
      setIsBookmarked(Boolean(json.isBookmarked));
    } catch {
      setIsBookmarked(!next);
      toast.error("Failed to update bookmark");
    } finally {
      setPendingBookmark(false);
    }
  };

  const toggleLearned = async () => {
    if (pendingLearned) return;
    const next = !isLearned;
    setIsLearned(next);

    if (!isLoggedIn) {
      try {
        const raw = localStorage.getItem(LEARNED_KEY);
        const map = raw ? JSON.parse(raw) : {};
        map[item.id] = next;
        localStorage.setItem(LEARNED_KEY, JSON.stringify(map));
      } catch {
        // ignore
      }
      return;
    }

    setPendingLearned(true);
    try {
      const res = await fetch(`/api/v1/conversations/${item.slug}/learned`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isLearned: next }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to update learned status");
      }
      setIsLearned(Boolean(json.isLearned));
    } catch {
      setIsLearned(!next);
      toast.error("Failed to update learned status");
    } finally {
      setPendingLearned(false);
    }
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <DrawerTitle className="sr-only">{item.english}</DrawerTitle>

        <div className="space-y-3.5 pb-[env(safe-area-inset-bottom)]">
          {/* Category & meta pills */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[#F26419]/12 px-2.5 py-0.5 text-[12px] font-semibold text-[#F26419] dark:bg-[#FF7A33]/18 dark:text-[#FF7A33]">
              {item.category}
            </span>
            <span className="rounded-full bg-black/[0.06] px-2.5 py-0.5 text-[12px] font-medium capitalize text-[#6E6E73] dark:bg-white/[0.1] dark:text-[#A8A29A]">
              {item.level} · {item.tone}
            </span>
          </div>

          {/* Phrase text */}
          <div>
            <h2 className="text-[22px] font-bold leading-snug tracking-[-0.015em] text-[#2B2721] dark:text-[#F5F1E8]">
              {item.english}
            </h2>
            <p className="mt-1.5 font-['Hind_Siliguri',sans-serif] text-[16.5px] leading-relaxed text-[#2B2721] dark:text-[#F5F1E8]">
              {item.bangla}
            </p>
            <p className="mt-0.5 font-['Hind_Siliguri',sans-serif] text-[14px] text-[#6E6E73] dark:text-[#A8A29A]">
              {item.pronunciation}
            </p>
          </div>

          {/* Listen button */}
          <button
            type="button"
            onClick={() => speak(item.english)}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#F26419] px-5 py-2.5 text-[15.5px] font-semibold text-white transition-transform active:scale-[0.98] dark:bg-[#FF7A33]"
          >
            <Volume2 className="size-4.5" />
            Listen
          </button>

          {/* Bookmark & Mark learned row */}
          <div className="flex items-center border-y border-black/[0.08] py-1 dark:border-white/[0.1]">
            <button
              type="button"
              disabled={pendingBookmark}
              onClick={toggleBookmark}
              className={cn(
                "flex flex-1 min-h-[40px] items-center justify-center gap-1.5 rounded-xl text-[14.5px] font-medium transition-colors active:bg-black/[0.05] dark:active:bg-white/[0.08]",
                isBookmarked
                  ? "font-semibold text-[#F26419] dark:text-[#FF7A33]"
                  : "text-[#6E6E73] dark:text-[#A8A29A]"
              )}
            >
              <Bookmark className={cn("size-4", isBookmarked && "fill-current")} />
              <span>{isBookmarked ? "Bookmarked" : "Bookmark"}</span>
            </button>

            <span className="h-5 w-[0.5px] bg-black/[0.12] dark:bg-white/[0.14]" />

            <button
              type="button"
              disabled={pendingLearned}
              onClick={toggleLearned}
              className={cn(
                "flex flex-1 min-h-[40px] items-center justify-center gap-1.5 rounded-xl text-[14.5px] font-medium transition-colors active:bg-black/[0.05] dark:active:bg-white/[0.08]",
                isLearned
                  ? "font-semibold text-[#F26419] dark:text-[#FF7A33]"
                  : "text-[#6E6E73] dark:text-[#A8A29A]"
              )}
            >
              <Check className="size-4 stroke-[2.4]" />
              <span>{isLearned ? "Learned" : "Mark learned"}</span>
            </button>
          </div>

          <p className="text-center font-['Hind_Siliguri',sans-serif] text-[13px] text-[#6E6E73] dark:text-[#A8A29A]">
            উত্তর, ব্যবহারবিধি ও কখন এড়িয়ে চলবেন তা দেখতে বিস্তারিত পেইজে যান
          </p>

          {/* CTA to full details page */}
          <Link
            href={`/conversations/categories/${item.slug}`}
            onClick={() => onOpenChange(false)}
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[#2B2721] px-5 py-2.5 text-[15.5px] font-semibold text-white transition-transform active:scale-[0.98] dark:bg-[#F5F1E8] dark:text-[#171410]"
          >
            <span>বিস্তারিত দেখুন · Full Details</span>
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
