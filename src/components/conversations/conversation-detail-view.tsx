"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { categoryToSlug, type ConversationItem } from "@/types/conversation";
import { useSpeak } from "@/lib/use-speak";
import styles from "./conversations.module.css";

function SpeakerIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M4 9v6h4l5 4V5L8 9H4z" />
      <path
        d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12"
        stroke="currentColor"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  );
}

const BOOKMARKS_KEY = "zeroenglish_conv_bookmarks";
const LEARNED_KEY = "zeroenglish_conv_learned";

export function ConversationDetailView({
  item,
  prevSlug,
  nextSlug,
  initialBookmarked = false,
  initialLearned = false,
  isAuthenticated: initialAuth = false,
}: {
  item: ConversationItem;
  prevSlug: string | null;
  nextSlug: string | null;
  initialBookmarked?: boolean;
  initialLearned?: boolean;
  isAuthenticated?: boolean;
}) {
  const speak = useSpeak();
  const { status } = useSession();
  const isLoggedIn = initialAuth || status === "authenticated";

  const [isBookmarked, setIsBookmarked] = useState(initialBookmarked);
  const [isLearned, setIsLearned] = useState(initialLearned);
  const [pendingBookmark, setPendingBookmark] = useState(false);
  const [pendingLearned, setPendingLearned] = useState(false);

  useEffect(() => {
    if (isLoggedIn) return;
    const t = setTimeout(() => {
      try {
        const bm = localStorage.getItem(BOOKMARKS_KEY);
        if (bm) {
          const parsed = JSON.parse(bm);
          setIsBookmarked(Boolean(parsed[item.id]));
        }
        const ln = localStorage.getItem(LEARNED_KEY);
        if (ln) {
          const parsed = JSON.parse(ln);
          setIsLearned(Boolean(parsed[item.id]));
        }
      } catch {
        // ignore storage errors
      }
    }, 0);
    return () => clearTimeout(t);
  }, [isLoggedIn, item.id]);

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

  const categoryHref = `/conversations/${categoryToSlug(item.category)}`;

  return (
    <div className={styles["conv-root"]}>
      <div className={styles["conv-container"]}>
        <div className={styles["conv-subbar"]}>
          <div className={styles["conv-subbar-side"]}>
            <Link
              href={categoryHref}
              className={styles["conv-backbtn"]}
              aria-label={`Back to ${item.category}`}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M15 5l-7 7 7 7" />
              </svg>
            </Link>
          </div>
          <h1 className={styles["conv-subbar-title"]}>{item.category}</h1>
          <div className={styles["conv-subbar-side"]} />
        </div>

        <section>
          <div className={styles["conv-detail-root"]}>
            <div className={styles["conv-group"]}>
              <div className={styles["conv-phrase-pad"]}>
                <h2 className={styles["conv-phrase-en"]}>{item.english}</h2>
                <p className={`${styles["conv-phrase-bn"]} ${styles["conv-bn"]}`}>
                  {item.bangla}
                </p>
                <p className={`${styles["conv-phrase-pron"]} ${styles["conv-bn"]}`}>
                  {item.pronunciation}
                </p>
                <button
                  type="button"
                  className={`${styles["conv-btn"]} ${styles["conv-btn-primary"]} ${styles["conv-listen-main"]}`}
                  onClick={() => speak(item.english)}
                >
                  <SpeakerIcon /> Listen
                </button>
                <div className={styles["conv-toggle-row"]}>
                  <button
                    type="button"
                    disabled={pendingBookmark}
                    className={isBookmarked ? styles.on : ""}
                    onClick={toggleBookmark}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill={isBookmarked ? "currentColor" : "none"}
                      stroke="currentColor"
                      strokeWidth="1.9"
                      strokeLinejoin="round"
                    >
                      <path d="M6 3h12a1 1 0 011 1v17l-7-4-7 4V4a1 1 0 011-1z" />
                    </svg>
                    {isBookmarked ? "Bookmarked" : "Bookmark"}
                  </button>
                  <span className={styles["conv-vdiv"]} />
                  <button
                    type="button"
                    disabled={pendingLearned}
                    className={isLearned ? styles.on : ""}
                    onClick={toggleLearned}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M4 12.5l5 5L20 6.5" />
                    </svg>
                    {isLearned ? "Learned" : "Mark learned"}
                  </button>
                </div>
              </div>
            </div>

            <div className={styles["conv-d-block"]}>
              <div
                className={`${styles["conv-section-h"]} ${styles["conv-bn-h"]} ${styles["conv-bn"]}`}
              >
                আপনি জবাবে বলতে পারেন
              </div>
              <div className={styles["conv-group"]}>
                {item.replies.map((r, idx) => (
                  <div key={idx} className={styles["conv-reply-row"]}>
                    <span className={styles["conv-reply-rt"]}>{r}</span>
                    <button
                      type="button"
                      className={styles["conv-spk"]}
                      aria-label="Listen"
                      onClick={() => speak(r)}
                    >
                      <SpeakerIcon />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className={styles["conv-d-block"]}>
              <div
                className={`${styles["conv-section-h"]} ${styles["conv-bn-h"]} ${styles["conv-bn"]}`}
              >
                কখন ব্যবহার করবেন
              </div>
              <div className={styles["conv-group"]}>
                <div className={`${styles["conv-text-row"]} ${styles["conv-bn"]}`}>
                  {item.usageNote}
                </div>
              </div>
            </div>

            <div className={styles["conv-d-block"]}>
              <div
                className={`${styles["conv-section-h"]} ${styles["conv-bn-h"]} ${styles["conv-bn"]}`}
              >
                কখন এড়িয়ে চলবেন
              </div>
              <div className={styles["conv-group"]}>
                <div className={`${styles["conv-text-row"]} ${styles["conv-bn"]}`}>
                  {item.avoidNote}
                </div>
              </div>
            </div>

            <p className={styles["conv-meta-line"]}>
              {item.level} · {item.tone} · {item.category}
            </p>

            <div className={styles["conv-prevnext"]}>
              {prevSlug ? (
                <Link href={`/conversations/categories/${prevSlug}`}>
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M15 5l-7 7 7 7" />
                  </svg>
                  Previous
                </Link>
              ) : (
                <button type="button" disabled>
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M15 5l-7 7 7 7" />
                  </svg>
                  Previous
                </button>
              )}

              {nextSlug ? (
                <Link href={`/conversations/categories/${nextSlug}`}>
                  Next
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M9 5l7 7-7 7" />
                  </svg>
                </Link>
              ) : (
                <button type="button" disabled>
                  Next
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
