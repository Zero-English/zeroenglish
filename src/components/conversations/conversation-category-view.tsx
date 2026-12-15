import Link from "next/link";
import type { ConversationItem } from "@/types/conversation";
import styles from "./conversations.module.css";

export function ConversationCategoryView({
  categoryName,
  items,
}: {
  categoryName: string;
  items: ConversationItem[];
}) {
  return (
    <div className={styles["conv-root"]}>
      <div className={styles["conv-container"]}>
        <div className={styles["conv-subbar"]}>
          <div className={styles["conv-subbar-side"]}>
            <Link
              href="/conversations"
              className={styles["conv-backbtn"]}
              aria-label="Back to Conversations"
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
          <h1 className={styles["conv-subbar-title"]}>{categoryName}</h1>
          <div className={styles["conv-subbar-side"]} />
        </div>

        <section>
          <div className={styles["conv-section-h"]}>
            Phrases{" "}
            <span className={styles["conv-count"]}>
              {items.length} {items.length === 1 ? "phrase" : "phrases"}
            </span>
          </div>
          <div
            className={`${styles["conv-group"]} ${styles["conv-grid-2"]} ${styles["conv-phrase-grid"]}`}
          >
            {items.map((d) => (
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
        </section>
      </div>
    </div>
  );
}
