"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { categoryToSlug, type ConversationItem } from "@/types/conversation";
import styles from "./conversations.module.css";

function SvgIcon({ path, fill }: { path: string; fill?: boolean }) {
  if (fill) {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d={path} />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={path} />
    </svg>
  );
}

const CATEGORY_ICON_PATHS: Record<string, { path: string; fill?: boolean }> = {
  common: {
    path: "M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z",
    fill: true,
  },
  "Greetings & First Contact": {
    path: "M21 11.5a8.5 8.5 0 01-12.4 7.5L3 20l1-5.6A8.5 8.5 0 1121 11.5z",
  },
  "Farewells & Goodbyes": {
    path: "M9 21H6a2 2 0 01-2-2V5a2 2 0 012-2h3M16 17l5-5-5-5M21 12H9",
  },
  "Small Talk & Everyday Chat": {
    path: "M8 12h.01M12 12h.01M16 12h.01M21 11.5a8.5 8.5 0 01-12.4 7.5L3 20l1-5.6A8.5 8.5 0 1121 11.5z",
  },
  "Gratitude, Apologies & Requests": {
    path: "M20.8 4.6a5.5 5.5 0 00-7.8 0L12 5.6l-1-1a5.5 5.5 0 00-7.8 7.8l1 1L12 21.2l7.8-7.8 1-1a5.5 5.5 0 000-7.8z",
  },
  "Opinions, Agreement & Disagreement": {
    path: "M9.1 9a3 3 0 015.8 1c0 2-3 2.6-3 4M12 17h.01M12 22a10 10 0 110-20 10 10 0 010 20z",
  },
  "Emotions, Reactions & Emphasis": {
    path: "M12 22a10 10 0 110-20 10 10 0 010 20zM8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01",
  },
  "Invitations, Plans & Time": {
    path: "M8 2v4M16 2v4M3 9h18M5 4h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2z",
  },
  "Travel, Directions & Getting Around": {
    path: "M12 22a10 10 0 110-20 10 10 0 010 20zM16.2 7.8l-2 6.3-6.4 2.1 2-6.3z",
  },
  "Shopping, Money & Dining": {
    path: "M6 7h15l-1.5 9h-12zM6 7L5 3H2M9 21a1 1 0 100-2 1 1 0 000 2zM20 21a1 1 0 100-2 1 1 0 000 2z",
  },
  "Study, Campus, Work & Tech": {
    path: "M4 19.5A2.5 2.5 0 016.5 17H20V4a2 2 0 00-2-2H6.5A2.5 2.5 0 004 4.5zM4 19.5A2.5 2.5 0 006.5 22H20v-5",
  },
  "Health, Emergencies & Difficult Moments": {
    path: "M12 22a10 10 0 110-20 10 10 0 010 20zM12 8v8M8 12h8",
  },
};

function ChevronIcon() {
  return (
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
  );
}

export function ConversationsClient({ initialData }: { initialData: ConversationItem[] }) {
  const [data] = useState<ConversationItem[]>(initialData);
  const [searchQuery, setSearchQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);

  const categories = useMemo(() => {
    const cats: string[] = [];
    data.forEach((d) => {
      if (!cats.includes(d.category)) cats.push(d.category);
    });
    return cats;
  }, [data]);

  const commonCount = useMemo(() => data.filter((d) => d.isCommon).length, [data]);

  const catCount = (cat: string) => data.filter((d) => d.category === cat).length;

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return data.filter((d) => {
      const hay =
        `${d.english} ${d.bangla} ${d.pronunciation} ${d.category} ${d.tags.join(" ")}`.toLowerCase();
      return hay.includes(q);
    });
  }, [data, searchQuery]);

  return (
    <div className={styles["conv-root"]}>
      <div className={styles["conv-container"]}>
        <div className={styles["conv-subbar"]}>
          <div className={styles["conv-subbar-side"]} />
          <h1 className={styles["conv-subbar-title"]}>Conversations</h1>
          <div className={styles["conv-subbar-side"]} />
        </div>

        <section>
          <div className={`${styles["conv-searchwrap"]} ${styles["conv-home-searchwrap"]}`}>
            <span className={styles["conv-search-ic"]} aria-hidden="true">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="M20 20l-3.5-3.5" />
              </svg>
            </span>
            <input
              ref={searchInputRef}
              type="text"
              inputMode="search"
              enterKeyHint="search"
              placeholder="Search"
              autoComplete="off"
              aria-label="Search phrases"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery.trim().length > 0 && (
              <button
                type="button"
                className={styles["conv-search-clear"]}
                aria-label="Clear search"
                onClick={() => {
                  setSearchQuery("");
                  searchInputRef.current?.focus();
                }}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="12" cy="12" r="9" fill="#AEAEB2" />
                  <path
                    d="M9 9l6 6M15 9l-6 6"
                    stroke="#fff"
                    strokeWidth="2"
                    strokeLinecap="round"
                    fill="none"
                  />
                </svg>
              </button>
            )}
          </div>

          {searchQuery.trim().length === 0 ? (
            data.length === 0 ? (
              <div className={styles["conv-empty"]}>
                <p className={styles["conv-empty-big"]}>No phrases yet</p>
                <p className={styles["conv-bn"]}>
                  এখনো কোনো বাক্য যোগ করা হয়নি। অ্যাডমিন প্যানেল থেকে যোগ করুন।
                </p>
              </div>
            ) : (
              <div>
                <div className={styles["conv-section-h"]}>Categories</div>
                <div
                  className={`${styles["conv-group"]} ${styles["conv-grid-2"]} ${styles["conv-cat-grid"]}`}
                >
                  {commonCount > 0 && (
                    <Link href="/conversations/common" className={styles["conv-row"]}>
                      <span className={styles["conv-chip-ic"]}>
                        <SvgIcon
                          path={CATEGORY_ICON_PATHS.common.path}
                          fill={CATEGORY_ICON_PATHS.common.fill}
                        />
                      </span>
                      <span className={styles["conv-rt"]}>
                        <b>Common Phrases</b>
                        <span className={styles["conv-bn"]}>সবচেয়ে বেশি ব্যবহৃত</span>
                      </span>
                      <ChevronIcon />
                    </Link>
                  )}

                  {categories.map((cat) => {
                    const iconMeta = CATEGORY_ICON_PATHS[cat] ?? {
                      path: "M21 11.5a8.5 8.5 0 01-12.4 7.5L3 20l1-5.6A8.5 8.5 0 1121 11.5z",
                    };
                    const count = catCount(cat);
                    return (
                      <Link
                        key={cat}
                        href={`/conversations/${categoryToSlug(cat)}`}
                        className={styles["conv-row"]}
                      >
                        <span className={styles["conv-chip-ic"]}>
                          <SvgIcon path={iconMeta.path} fill={iconMeta.fill} />
                        </span>
                        <span className={styles["conv-rt"]}>
                          <b>{cat}</b>
                          <span>
                            {count} {count === 1 ? "phrase" : "phrases"}
                          </span>
                        </span>
                        <ChevronIcon />
                      </Link>
                    );
                  })}
                </div>
              </div>
            )
          ) : (
            <div>
              <div className={styles["conv-section-h"]}>
                Results{" "}
                <span className={styles["conv-count"]}>
                  {searchResults.length > 0
                    ? `${searchResults.length} ${searchResults.length === 1 ? "phrase" : "phrases"}`
                    : ""}
                </span>
              </div>

              {searchResults.length > 0 ? (
                <div
                  className={`${styles["conv-group"]} ${styles["conv-grid-2"]} ${styles["conv-phrase-grid"]}`}
                >
                  {searchResults.map((d) => (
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
                      <ChevronIcon />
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
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
