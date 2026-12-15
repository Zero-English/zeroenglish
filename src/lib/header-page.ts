/**
 * Automatic route hierarchy navigation for Zero English headers.
 *
 * Automatically resolves the step-by-step parent link and titles from the URL structure:
 *
 * e.g.:
 * /grammar/tenses/present-simple  --> back to /grammar/tenses
 * /grammar/tenses                 --> back to /grammar
 * /grammar                        --> back to /dashboard
 * /dashboard                      --> back to / (Home)
 * /                               --> Root (no back button, shows Logo)
 *
 * Completely scalable without manually maintaining a JSON config for every page.
 */

export interface HeaderPage {
  titleBn: string;
  titleEn: string;
  /** Parent route in the URL hierarchy; `null` for root page. */
  parentHref: string | null;
  parentTitleBn?: string;
  parentTitleEn?: string;
}

// Convert western digits to Bengali numerals
export function toBengaliDigits(str: string | number): string {
  const bnDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
  return String(str).replace(/\d/g, (d) => bnDigits[Number(d)] ?? d);
}

// Dictionary of known segment translations
const SEGMENT_LABELS: Record<string, { en: string; bn: string }> = {
  dashboard: { en: "Dashboard", bn: "ড্যাশবোর্ড" },
  home: { en: "Home", bn: "মূলপাতা" },
  vocabulary: { en: "Vocabulary", bn: "শব্দভাণ্ডার" },
  words: { en: "Vocabulary", bn: "শব্দভাণ্ডার" },
  word: { en: "Word", bn: "শব্দ" },
  grammar: { en: "Grammar", bn: "গ্রামার" },
  conversations: { en: "Conversations", bn: "কনভারসেশন" },
  conversation: { en: "Conversation", bn: "কনভারসেশন" },
  common: { en: "Common Phrases", bn: "সাধারণ বাক্য" },
  quiz: { en: "Quiz", bn: "কুইজ" },
  written: { en: "Written", bn: "লিখিত" },
  submissions: { en: "My Submissions", bn: "আমার সাবমিশন" },
  guidelines: { en: "Guidelines", bn: "গাইডলাইন" },
  queue: { en: "Review Queue", bn: "রিভিউ কিউ" },
  news: { en: "News", bn: "নিউজ" },
  profile: { en: "Profile", bn: "প্রোফাইল" },
  leaderboard: { en: "Leaderboard", bn: "লিডারবোর্ড" },
  search: { en: "Search", bn: "অনুসন্ধান" },
  contact: { en: "Contact", bn: "যোগাযোগ" },
  contribute: { en: "Contribute", bn: "কন্ট্রিবিউট" },
  join: { en: "Join", bn: "যোগ দিন" },
  privacy: { en: "Privacy", bn: "গোপনীয়তা" },
  about: { en: "About", bn: "সম্পর্কে" },
  admin: { en: "Admin", bn: "অ্যাডমিন" },
  rules: { en: "Grammar Rules", bn: "গ্রামার নিয়ম" },
  categories: { en: "Categories", bn: "ক্যাটেগরি" },
  lessons: { en: "Lessons", bn: "লেসন" },
  quizzes: { en: "Quizzes", bn: "কুইজ" },

  // Grammar Categories
  tenses: { en: "Core Tenses", bn: "মূল Tense" },
  questions: { en: "Questions", bn: "প্রশ্ন ও না-বোধক" },
  modals: { en: "Modal Verbs", bn: "মডাল ভার্ব" },
  structure: { en: "Sentence Structure", bn: "বাক্য গঠন" },
  conditionals: { en: "Conditionals", bn: "শর্তমূলক বাক্য" },

  // Quizzes
  daily: { en: "Daily Quiz", bn: "দৈনিক কুইজ" },
  exam: { en: "Exam", bn: "পরীক্ষা" },
  quick: { en: "Quick Quiz", bn: "কুইক কুইজ" },
  class: { en: "Class Quiz", bn: "ক্লাস কুইজ" },
  results: { en: "Results", bn: "ফলাফল" },
  mistakes: { en: "Mistakes", bn: "ভুলসমূহ" },
  question: { en: "Question", bn: "প্রশ্ন" },
  "quiz-results": { en: "Quiz Results", bn: "কুইজ ফলাফল" },
  "vocabulary-exam-results": { en: "Exam Results", bn: "পরীক্ষার ফলাফল" },
};

const LEVEL_LABELS: Record<string, { en: string; bn: string }> = {
  a1: { en: "A1 · Beginner", bn: "A1 · প্রারম্ভিক" },
  a2: { en: "A2 · Elementary", bn: "A2 · প্রাথমিক" },
  b1: { en: "B1 · Intermediate", bn: "B1 · মাধ্যমিক" },
  b2: { en: "B2 · Upper Intermediate", bn: "B2 · উচ্চ-মাধ্যমিক" },
  c1: { en: "C1 · Advanced", bn: "C1 · অগ্রসর" },
  c2: { en: "C2 · Mastery", bn: "C2 · বিশেষজ্ঞ" },
};

function normalizePathname(pathname: string): string {
  const withoutQuery = pathname.split("?")[0].split("#")[0];
  const withLeadingSlash = withoutQuery.startsWith("/") ? withoutQuery : `/${withoutQuery}`;
  const stripped = withLeadingSlash.replace(/\/+$/, "");
  return stripped || "/";
}

function decodeSegment(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

/** "present-simple" → "Present Simple" */
export function labelFromSegment(segment: string): string {
  return decodeSegment(segment)
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\p{L}/gu, (char) => char.toUpperCase());
}

/** Get localized display label for a single segment */
export function getSegmentLabel(
  segment: string,
  options?: { isLevelParent?: boolean }
): { en: string; bn: string } {
  const clean = decodeSegment(segment).toLowerCase().trim();

  // If numeric (e.g. "3" for page 3)
  if (/^\d+$/.test(clean)) {
    return {
      en: `Page ${clean}`,
      bn: `পৃষ্ঠা ${toBengaliDigits(clean)}`,
    };
  }

  // Check CEFR level (A1, A2, etc.)
  if (LEVEL_LABELS[clean]) {
    if (options?.isLevelParent) {
      return { en: clean.toUpperCase(), bn: clean.toUpperCase() };
    }
    return LEVEL_LABELS[clean];
  }

  // Check known translations
  if (SEGMENT_LABELS[clean]) {
    return SEGMENT_LABELS[clean];
  }

  // Fallback: title-case the slug
  const title = labelFromSegment(clean);
  return { en: title, bn: title };
}

/** Resolves the human-readable title of a parent path */
export function getParentTitle(parentHref: string | null): { en: string; bn: string } {
  if (!parentHref || parentHref === "/") {
    return { en: "Home", bn: "মূলপাতা" };
  }
  const clean = parentHref.replace(/\/$/, "");
  if (clean === "/dashboard") {
    return { en: "Dashboard", bn: "ড্যাশবোর্ড" };
  }

  const segments = clean.split("/").filter(Boolean);
  if (segments.length === 0) {
    return { en: "Home", bn: "মূলপাতা" };
  }

  const lastSeg = segments[segments.length - 1];
  // If the last segment is a CEFR level (e.g. /vocabulary/a1), return "A1"
  if (/^[abc][12]$/i.test(lastSeg)) {
    return { en: lastSeg.toUpperCase(), bn: lastSeg.toUpperCase() };
  }

  return getSegmentLabel(lastSeg, { isLevelParent: true });
}

/**
 * Automatically walks up the URL hierarchy:
 * - "/" and "/about" return null (showing Logo on home).
 * - "/dashboard" returns parentHref "/" (Home).
 * - Single-segment top level pages (e.g. "/grammar") return parentHref "/dashboard".
 * - Multi-segment sub-pages (e.g. "/grammar/category/lesson") return parentHref "/grammar/category".
 */
export function getHeaderPage(pathname: string): HeaderPage | null {
  const path = normalizePathname(pathname);

  // Logo pages (home & about)
  if (path === "/" || path === "/about") {
    return null;
  }

  const segments = path.split("/").filter(Boolean);

  // 1. Dashboard: top of authenticated hierarchy -> goes to "/"
  if (path === "/dashboard") {
    return {
      titleEn: "Dashboard",
      titleBn: "ড্যাশবোর্ড",
      parentHref: "/",
      parentTitleEn: "Home",
      parentTitleBn: "মূলপাতা",
    };
  }

  // 2. Vocabulary special sub-routes
  // Single word page like /word/[slug] or /words/[slug] -> parent is /vocabulary
  if ((segments[0] === "word" || segments[0] === "words") && segments.length >= 2) {
    const wordLabel = labelFromSegment(segments[1]);
    return {
      titleEn: wordLabel,
      titleBn: wordLabel,
      parentHref: "/vocabulary",
      parentTitleEn: "Vocabulary",
      parentTitleBn: "শব্দভাণ্ডার",
    };
  }

  // Vocabulary level pagination /vocabulary/[level]/[pageNum] -> parent is /vocabulary/[level]
  if (segments[0] === "vocabulary" && segments.length === 3 && /^\d+$/.test(segments[2])) {
    const levelKey = segments[1].toLowerCase();
    const levelDisplay = levelKey.toUpperCase();
    const pageNum = segments[2];
    return {
      titleEn: `${levelDisplay} · Page ${pageNum}`,
      titleBn: `${levelDisplay} · পৃষ্ঠা ${toBengaliDigits(pageNum)}`,
      parentHref: `/vocabulary/${segments[1]}`,
      parentTitleEn: levelDisplay,
      parentTitleBn: levelDisplay,
    };
  }

  // 2b. Conversations phrase detail /conversations/categories/[slug] -> parent is /conversations
  if (segments[0] === "conversations" && segments[1] === "categories" && segments.length === 3) {
    const phraseLabel = labelFromSegment(segments[2]);
    return {
      titleEn: phraseLabel,
      titleBn: phraseLabel,
      parentHref: "/conversations",
      parentTitleEn: "Conversations",
      parentTitleBn: "কনভারসেশন",
    };
  }

  // 3. Top-level feature hub (segments.length === 1, e.g. /grammar, /vocabulary, /quiz, /written, /news, /profile)
  // Clicking back from any top-level feature goes to /dashboard!
  if (segments.length === 1) {
    const label = getSegmentLabel(segments[0]);
    return {
      titleEn: label.en,
      titleBn: label.bn,
      parentHref: "/dashboard",
      parentTitleEn: "Dashboard",
      parentTitleBn: "ড্যাশবোর্ড",
    };
  }

  // 4. Scalable multi-segment hierarchy (segments.length > 1)
  // Step-by-step: slice off the last segment to get the immediate parent
  const parentHref = `/${segments.slice(0, -1).join("/")}`;
  const currentSegment = segments[segments.length - 1];

  const currentLabel = getSegmentLabel(currentSegment);
  const parentLabel = getParentTitle(parentHref);

  return {
    titleEn: currentLabel.en,
    titleBn: currentLabel.bn,
    parentHref,
    parentTitleEn: parentLabel.en,
    parentTitleBn: parentLabel.bn,
  };
}
