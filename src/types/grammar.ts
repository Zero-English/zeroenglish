export interface GrammarCategory {
  id: string;
  name: string;
  bn: string;
  color: string;
  desc: string;
  topics: string;
  icon: string;
}

export interface WhenToUseItem {
  t: string;
  b: string;
  e: string;
}

export interface SentencePatternItem {
  k: string;
  label: string;
  f: string;
  e: string;
  b: string;
}

export interface SpeakingPatternItem {
  f: string;
  e: string;
  m: string;
}

export interface CommonMistakeItem {
  w: string;
  r: string;
  n: string;
}

export interface QuizQuestion {
  s: string;
  q: string;
  o: string[];
  a: number;
  why: string;
}

export interface GrammarLesson {
  id: string;
  cat: string;
  title: string;
  bn: string;
  level: string;
  mins: number;
  whenUse: WhenToUseItem[];
  patterns: SentencePatternItem[];
  speaking: SpeakingPatternItem[];
  mistakes: CommonMistakeItem[];
  quiz: QuizQuestion[];
}

export interface GrammarData {
  categories: GrammarCategory[];
  catLessons: Record<string, string[]>;
  lessons: GrammarLesson[];
}
