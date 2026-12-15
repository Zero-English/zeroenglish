"use client";

import { useState } from "react";
import { useT } from "@/components/language-provider";
import { cn } from "@/lib/utils";
import { MySubmissions } from "./my-submissions";
import { MyGrammarRuleSubmissions } from "./grammar-rule-contribute";
import { MyWrittenSubmissions } from "./my-written-submissions";
import { MyConversationSubmissions } from "./my-conversation-submissions";

type SubTab = "content" | "grammar" | "written" | "conversation";

export function SubmissionsSubPageView() {
  const t = useT();
  const [tab, setTab] = useState<SubTab>("content");

  const tabs: { key: SubTab; labelBn: string; labelEn: string }[] = [
    { key: "content", labelBn: "কুইজ ও শব্দ", labelEn: "Content" },
    { key: "grammar", labelBn: "গ্রামার", labelEn: "Grammar" },
    { key: "written", labelBn: "রাইটিং", labelEn: "Written" },
    { key: "conversation", labelBn: "কনভারসেশন", labelEn: "Conversation" },
  ];

  return (
    <div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 rounded-[12px] bg-muted p-1 border border-border/50 mb-5">
        {tabs.map((item) => {
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={cn(
                "min-h-[36px] rounded-[9px] px-3 text-[13.5px] font-medium transition-all cursor-pointer",
                active
                  ? "bg-card text-foreground font-semibold shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {t(item.labelBn, item.labelEn)}
            </button>
          );
        })}
      </div>

      {tab === "content" && <MySubmissions />}
      {tab === "grammar" && <MyGrammarRuleSubmissions />}
      {tab === "written" && <MyWrittenSubmissions />}
      {tab === "conversation" && <MyConversationSubmissions />}
    </div>
  );
}
