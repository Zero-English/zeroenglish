"use client";

import { useMemo } from "react";
import Link from "next/link";
import type { ConversationItem } from "@/types/conversation";
import { useHeaderSearchStore } from "@/lib/header-search-store";
import styles from "./conversations.module.css";

export function ConversationCategoryView({
  categoryName: _categoryName,
  items,
}: {
  categoryName: string;
  items: ConversationItem[];
}) {
  const headerSearchQuery = useHeaderSearchStore((s) => s.query);

  const filteredItems = useMemo(() => {
    const q = headerSearchQuery.trim().toLowerCase();
    if (!q) return items;
    return items.filter((d) => {
      const hay =
        `${d.english} ${d.bangla} ${d.pronunciation} ${d.tags.join(" ")}`.toLowerCase();
      return hay.includes(q);
    });
  }, [items, headerSearchQuery]);

  return (
    <div className={styles["conv-root"]}>
      <div className={styles["conv-container"]}>
        <section>
          <div className={styles["conv-section-h"]}>
            Phrases{" "}
            <span className={styles["conv-count"]}>
              {filteredItems.length} {filteredItems.length === 1 ? "phrase" : "phrases"}
            </span>
          </div>
          {filteredItems.length > 0 ? (
            <div
              className={`${styles["conv-group"]} ${styles["conv-grid-2"]} ${styles["conv-phrase-grid"]}`}
            >
              {filteredItems.map((d) => (
                <Link
                  key={d.id}
                  href={`/conversations/categories/${d.slug}`}
                  className={`${styles["conv-row"]} ${styles["conv-plain"]}`}
                >
                  <span className={styles["conv-rt"]}>
                    <b>{d.english}</b>
                    <span className={`${styles["conv-bn"]} ${styles["conv-wrap"]}`}>
                      {d.bangla}
                    </span>
                  </span>
                  <span className={styles["conv-chev"]}>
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
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <div className={styles["conv-empty"]}>
              <p className={styles["conv-empty-big"]}>No phrases found</p>
              <p className={styles["conv-bn"]}>
                এই শব্দে কোনো বাক্য মেলেনি। অন্য শব্দ দিয়ে চেষ্টা করুন।
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
