import { z } from "zod";

export const levelEnumSchema = z.enum(["A1", "A2", "B1", "B2", "C1", "C2"]);

const normalizeWordTypos = (data: unknown) => {
    if (typeof data !== "object" || data === null || Array.isArray(data)) return data;
    const record = data as Record<string, unknown>;
    if (record.antononyms !== undefined && record.antonyms === undefined) {
        return { ...record, antonyms: record.antononyms };
    }
    return data;
};

export const wordRowSchema = z.preprocess(
    normalizeWordTypos,
    z.object({
        word: z.string().trim().min(1, "word is required"),
        meaningBn: z.array(z.string()).default([]),
        synonyms: z.array(z.string()).default([]),
        antonyms: z.array(z.string()).default([]),
        definitionEn: z.string().default(""),
        definitionBn: z.string().default(""),
        examplesEn: z.array(z.string()).default([]),
        examplesBn: z.array(z.string()).default([]),
        level: levelEnumSchema.default("A1"),
        category: z.string().default("Oxford5000"),
        wordType: z.array(z.string()).default([]),
    }),
);

export const wordsArraySchema = z.array(wordRowSchema);

export type WordRowInput = z.infer<typeof wordRowSchema>;

export const quizTypeEnumSchema = z.enum([
  "ENGLISH_TO_BANGLA",
  "BANGLA_TO_ENGLISH",
  "SYNONYMS",
  "ANTONYMS",
  "MIXED",
  "IDIOMS_AND_PHRASES",
  "PREPOSITIONS",
  "TRUE_FALSE",
]);

export const quizTypeNameEnumSchema = z.enum([
  "english_to_bangla",
  "bangla_to_english",
  "synonym",
  "antonym",
]);

export const quizLevelOptionEnumSchema = z.enum([
  "A1",
  "A2",
  "B1",
  "B2",
  "C1",
  "C2",
  "Random",
]);

export const quizGenerateSchema = z.object({
  quizType: quizTypeNameEnumSchema,
  levels: z.array(quizLevelOptionEnumSchema).max(7).default([]),
  quantity: z.number().int().positive("quantity must be positive").max(200),
  useAllQuestions: z.boolean().default(false),
  wordIds: z.array(z.number().int().positive()).optional(),
  excludeWordIds: z.array(z.number().int().positive()).optional(),
});

export const quizPoolSchema = z.object({
  quizType: quizTypeNameEnumSchema,
  levels: z.array(quizLevelOptionEnumSchema).max(7).default([]),
  wordIds: z.array(z.number().int().positive()).optional(),
  excludeWordIds: z.array(z.number().int().positive()).optional(),
});

export type QuizGenerateInput = z.infer<typeof quizGenerateSchema>;
export type QuizPoolInput = z.infer<typeof quizPoolSchema>;

export const difficultyLevelEnumSchema = z.enum(["EASY", "MEDIUM", "HARD"]);

export const quizQuestionSchema = z.object({
  quizType: z.string().trim().min(1, "Quiz type is required").max(50),
  questionText: z.string().trim().min(1, "Question text is required"),
  options: z.array(z.string().min(1)).min(2, "At least 2 options are required"),
  difficultyLevel: difficultyLevelEnumSchema,
  answer: z.string().trim().min(1, "Answer is required"),
  explanation: z.string().trim().optional().default(""),
  isPending: z.boolean().optional(),
});

export type QuizQuestionInput = z.infer<typeof quizQuestionSchema>;

export const bulkQuizUpdateSchema = z
  .object({
    ids: z
      .array(z.number().int().positive())
      .min(1, "At least one question id is required")
      .max(1000, "Too many question ids (max 1000)"),
    isPending: z.boolean().optional(),
    difficultyLevel: difficultyLevelEnumSchema.optional(),
    quizType: z.string().trim().min(1, "Quiz type is required").max(50).optional(),
  })
  .refine(
    (data) =>
      data.isPending !== undefined ||
      data.difficultyLevel !== undefined ||
      data.quizType !== undefined,
    {
      message: "At least one field (isPending, difficultyLevel, quizType) is required",
    }
  );

export const bulkWordUpdateSchema = z
  .object({
    ids: z
      .array(z.number().int().positive())
      .min(1, "At least one word id is required")
      .max(1000, "Too many word ids (max 1000)"),
    isPending: z.boolean().optional(),
  })
  .refine((data) => data.isPending !== undefined, {
    message: "At least one field (isPending) is required",
  });

export const quizQuestionsArraySchema = z
  .array(quizQuestionSchema)
  .min(1, "At least one question is required")
  .max(10_000, "Too many questions in one file (max 10000)");

export const quizClassEnumSchema = z.enum([
  "PrePrimary",
  "Class1",
  "Class2",
  "Class3",
  "Class4",
  "Class5",
  "Class6",
  "Class7",
  "Class8",
  "SSC",
  "HSC",
  "IELTS",
  "TOEFL",
  "University",
  "Masters",
  "Diploma",
  "BCS",
  "JOB",
]);

export const bulkQuizQuestionSchema = z.object({
  quizType: z.string().trim().min(1, "Quiz type is required").max(50),
  questionText: z.string().trim().min(1, "Question text is required"),
  options: z.array(z.string().min(1)).min(2, "At least 2 options are required"),
  difficultyLevel: difficultyLevelEnumSchema,
  answer: z.string().trim().min(1, "Answer is required"),
  class: z.array(quizClassEnumSchema).default([]),
  explanation: z.string().trim().optional().default(""),
});

export const bulkQuizUploadSchema = z
  .array(bulkQuizQuestionSchema)
  .min(1, "At least one question is required")
  .max(10_000, "Too many questions in one file (max 10000)");

export type BulkQuizUploadInput = z.infer<typeof bulkQuizUploadSchema>;

export const quizTypeSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(50),
});

export const quizTypeUpdateSchema = quizTypeSchema.partial();

export type QuizTypeInput = z.infer<typeof quizTypeSchema>;
export type QuizTypeUpdateInput = z.infer<typeof quizTypeUpdateSchema>;

export const quizTypesArraySchema = z
  .array(quizTypeSchema)
  .min(1, "At least one quiz type is required")
  .max(10_000, "Too many quiz types in one file (max 10000)");

export const quizModeEnumSchema = z.enum(["PRACTICE", "WEEKLY", "BIWEEKLY"]);

export const combinedExamResultStatusEnumSchema = z.enum([
  "SUBMITTED",
  "LATE_SUBMITTED",
  "ABANDONED",
  "REATTEMPTED",
]);

export const combinedExamResultSchema = z
  .object({
    clientId: z.string().trim().max(64).nullish(),
    examId: z.number().int().positive("examId must be positive").nullish(),
    title: z.string().trim().max(200).nullish(),
    mode: quizModeEnumSchema.default("PRACTICE"),
    // Any quiz type name that exists in the QuizType table is valid here,
    // including grammar topic names created at runtime (the service resolves
    // the row by name and rejects unknown values).
    quizType: z
      .string()
      .trim()
      .min(1, "quizType is required")
      .max(50, "quizType is too long"),
    questionCount: z.number().int().positive("questionCount must be positive"),
    levels: z.array(levelEnumSchema).min(1, "At least one level is required"),
    timePerQuestion: z.number().int().nonnegative("timePerQuestion must be non-negative"),
    timeTotalQuiz: z.number().int().nonnegative("timeTotalQuiz must be non-negative"),
    scheduleEnabled: z.boolean().default(false),
    scheduledOpeningTime: z.string().datetime().nullish(),
    scheduledClosingTime: z.string().datetime().nullish(),
    correctAnswers: z
      .number()
      .int()
      .nonnegative("correctAnswers must be non-negative"),
    scoreInPercent: z.number().int().min(0, "scoreInPercent must be >= 0").max(100, "scoreInPercent must be <= 100"),
    totalScore: z.number().int().nonnegative("totalScore must be non-negative"),
    status: combinedExamResultStatusEnumSchema.nullish(),
    correctQuestionIds: z
      .array(z.number().int().positive("question id must be positive"))
      .max(200, "Too many question ids")
      .default([]),
    incorrectQuestionIds: z
      .array(z.number().int().positive("question id must be positive"))
      .max(200, "Too many question ids")
      .default([]),
  });

export type CombinedExamResultInput = z.infer<typeof combinedExamResultSchema>;

export const combinedExamResultVocabularySchema = z.object({
  correctWordIds: z.array(z.number().int().positive()).default([]),
  incorrectWordIds: z.array(z.number().int().positive()).default([]),
  scoreInPercent: z
    .number()
    .int()
    .min(0, "scoreInPercent must be >= 0")
    .max(100, "scoreInPercent must be <= 100"),
  levels: z.array(levelEnumSchema).min(1, "At least one level is required"),
  timePerWord: z
    .number()
    .int()
    .nonnegative("timePerWord must be non-negative"),
  quizType: quizTypeEnumSchema,
});

export type CombinedExamResultVocabularyInput = z.infer<
  typeof combinedExamResultVocabularySchema
>;

export const dailyPracticeSubmitSchema = z.object({
  clientId: z.string().trim().max(64).nullish(),
  clientDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format (expected YYYY-MM-DD)")
    .optional(),
  correctAnswers: z
    .number()
    .int()
    .min(0, "correctAnswers must be >= 0")
    .max(10, "correctAnswers must be <= 10"),
  scoreInPercent: z
    .number()
    .int()
    .min(0, "scoreInPercent must be >= 0")
    .max(100, "scoreInPercent must be <= 100"),
  totalScore: z.number().int().nonnegative("totalScore must be non-negative"),
  timeTotalQuiz: z
    .number()
    .int()
    .nonnegative("timeTotalQuiz must be non-negative"),
  correctWordIds: z
    .array(z.number().int().positive("word id must be positive"))
    .default([]),
  incorrectWordIds: z
    .array(z.number().int().positive("word id must be positive"))
    .default([]),
  correctQuestionIds: z
    .array(z.number().int().positive("question id must be positive"))
    .default([]),
  incorrectQuestionIds: z
    .array(z.number().int().positive("question id must be positive"))
    .default([]),
  levels: z.array(levelEnumSchema).default(["A1"]),
});

export type DailyPracticeSubmitInput = z.infer<typeof dailyPracticeSubmitSchema>;

const quizExamBaseSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  mode: quizModeEnumSchema,
  questionCount: z
    .number()
    .int()
    .positive("questionCount must be positive")
    .optional(),
  levels: z.array(levelEnumSchema).min(1, "At least one level is required"),
  questionIds: z
    .array(z.number().int().positive())
    .min(1, "At least one question is required"),
  timePerQuestion: z
    .number()
    .int()
    .nonnegative("timePerQuestion must be non-negative"),
  scheduleEnabled: z.boolean().default(false),
  scheduledOpeningTime: z.string().datetime().nullish(),
  scheduledClosingTime: z.string().datetime().nullish(),
  resultsPublished: z.boolean().default(false),
});

const quizExamScheduleRefinement = (
  data: {
    scheduleEnabled?: boolean;
    scheduledOpeningTime?: string | null;
    scheduledClosingTime?: string | null;
  }
) => {
  if (
    data.scheduleEnabled &&
    data.scheduledOpeningTime &&
    data.scheduledClosingTime
  ) {
    return new Date(data.scheduledOpeningTime) < new Date(data.scheduledClosingTime);
  }
  return true;
};

const quizExamScheduleMessage = {
  message: "Opening time must be before closing time",
  path: ["scheduledClosingTime"],
};

export const quizExamSchema = quizExamBaseSchema.refine(
  quizExamScheduleRefinement,
  quizExamScheduleMessage
);

export const quizExamUpdateSchema =
  quizExamBaseSchema.partial().refine(quizExamScheduleRefinement, quizExamScheduleMessage);

export const quizExamPublishSchema = z.object({
  published: z.boolean(),
});

export const quizExamSubmitAnswerSchema = z.object({
  questionId: z.number().int().positive("questionId must be positive"),
  selectedOption: z.string().trim().min(1, "selectedOption is required"),
});

export const quizExamSubmitSchema = z.object({
  clientId: z.string().trim().max(64).nullish(),
  timeTotalQuiz: z.number().int().nonnegative().nullish(),
  status: combinedExamResultStatusEnumSchema.nullish(),
  answers: z.array(quizExamSubmitAnswerSchema).default([]),
});

export type QuizExamSubmitInput = z.infer<typeof quizExamSubmitSchema>;

export type QuizExamInput = z.infer<typeof quizExamSchema>;
export type QuizExamUpdateInput = z.infer<typeof quizExamUpdateSchema>;
export type QuizExamPublishInput = z.infer<typeof quizExamPublishSchema>;

export const quizExamsArraySchema = z
  .array(quizExamSchema)
  .min(1, "At least one exam is required")
  .max(1000, "Too many exams in one file (max 1000)");

export const updateUserSchema = z
  .object({
    name: z.string().trim().max(120).nullable().optional(),
    user_name: z.string().trim().min(1, "Username is required").max(50),
    email: z.string().trim().min(1, "Email is required").email("Invalid email address"),
    role: z.enum(["user", "admin", "contributor"]),
    image: z.string().trim().max(500).nullable().optional(),
    institutionName: z.string().trim().max(200).nullable().optional(),
    bio: z.string().trim().max(1000).nullable().optional(),
    class: quizClassEnumSchema.nullable().optional(),
    gender: z.enum(["MALE", "FEMALE", "NOT_SET"]).nullable().optional(),
    socialLinks: z
      .array(z.string().trim().max(500))
      .max(10, "Too many social links (max 10)")
      .optional(),
  })
  .strict();

export type UpdateUserInput = z.infer<typeof updateUserSchema>;

export const genderEnumSchema = z.enum(["MALE", "FEMALE", "NOT_SET"]);

export const profileUpdateSchema = z
  .object({
    name: z.string().trim().max(120).nullable().optional(),
    user_name: z.string().trim().min(1, "Username is required").max(50),
    institutionName: z.string().trim().max(200).nullable().optional(),
    bio: z.string().trim().max(1000).nullable().optional(),
    class: quizClassEnumSchema.nullable().optional(),
    gender: genderEnumSchema.nullable().optional(),
    socialLinks: z
      .array(z.string().trim().max(500))
      .max(10, "Too many social links (max 10)")
      .optional(),
  })
  .strict();

export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;

export const FOLDER_NAME_REGEX = /^[A-Za-z0-9 _-]+$/;

export const mediaUpdateSchema = z
    .object({
        altText: z.string().trim().max(500).optional(),
        caption: z.string().trim().max(2000).optional(),
        tags: z.array(z.string().trim().min(1).max(50)).max(50).optional(),
        folder: z
            .string()
            .trim()
            .max(40)
            .regex(FOLDER_NAME_REGEX, "Invalid folder name")
            .nullable()
            .optional(),
    })
    .strict();

export type MediaUpdateInput = z.infer<typeof mediaUpdateSchema>;

export const folderCreateSchema = z.object({
    name: z
        .string()
        .trim()
        .min(1, "Folder name is required")
        .max(40, "Folder name must be 40 characters or fewer")
        .regex(FOLDER_NAME_REGEX, "Folder name can only contain letters, numbers, spaces, hyphens and underscores"),
});

export type FolderCreateInput = z.infer<typeof folderCreateSchema>;

export const slugSchema = z
    .string()
    .trim()
    .min(1, "Slug is required")
    .max(200, "Slug must be 200 characters or fewer")
    .regex(
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
        "Slug can only contain lowercase letters, numbers and hyphens",
    );

export const blogSchema = z
    .object({
        titleEn: z.string().trim().min(1, "English title is required").max(300),
        titleBn: z.string().trim().min(1, "Bangla title is required").max(300),
        descriptionEn: z.string().trim().min(1, "English description is required").max(3000),
        descriptionBn: z.string().trim().min(1, "Bangla description is required").max(3000),
        metaTitle: z.string().trim().max(300).nullish(),
        metaDescription: z.string().trim().max(1000).nullish(),
        slug: slugSchema.nullish(),
        keywords: z.array(z.string().trim().min(1).max(100)).max(50).default([]),
        contentEn: z.string().default(""),
        contentBn: z.string().default(""),
        featuredMediaId: z.number().int().positive().nullish(),
        published: z.boolean().default(false),
    })
    .strict();

export const blogUpdateSchema = blogSchema.partial();

export const blogPublishSchema = z.object({
    published: z.boolean(),
});

export type BlogInput = z.infer<typeof blogSchema>;
export type BlogUpdateInput = z.infer<typeof blogUpdateSchema>;
export type BlogPublishInput = z.infer<typeof blogPublishSchema>;

export const writtenStatusEnumSchema = z.enum(["PENDING", "APPROVED", "REJECTED"]);
export type WrittenStatus = z.infer<typeof writtenStatusEnumSchema>;

export const writtenTypeSchema = z.object({
    name: z.string().trim().min(1, "Name is required").max(100),
});
export type WrittenTypeInput = z.infer<typeof writtenTypeSchema>;

export const writtenSchema = z
    .object({
        titleEn: z.string().trim().min(1, "English title is required").max(300),
        titleBn: z.string().trim().min(1, "Bangla title is required").max(300),
        contentEnEasy: z.string().default(""),
        contentEnMedium: z.string().default(""),
        contentEnHard: z.string().default(""),
        contentBnEasy: z.string().default(""),
        contentBnMedium: z.string().default(""),
        contentBnHard: z.string().default(""),
        writtenTypeId: z.coerce.number().int().positive("Writing type is required"),
        metaTitle: z.string().trim().max(300).nullish().default(""),
        metaDescription: z.string().trim().max(1000).nullish().default(""),
        slug: slugSchema.nullish(),
        status: writtenStatusEnumSchema.default("PENDING"),
        keywords: z.array(z.string().trim().min(1).max(100)).max(50).default([]),
        published: z.boolean().default(false),
    })
    .strict();

export const writtenUpdateSchema = writtenSchema.partial();

export const writtenStatusUpdateSchema = z.object({
    status: writtenStatusEnumSchema,
    published: z.boolean().optional(),
});

export const bulkWrittenStatusUpdateSchema = z.object({
    ids: z.array(z.number().int().positive()).min(1, "At least one id is required"),
    status: writtenStatusEnumSchema,
});

export type WrittenInput = z.infer<typeof writtenSchema>;
export type WrittenUpdateInput = z.infer<typeof writtenUpdateSchema>;
export type WrittenStatusUpdateInput = z.infer<typeof writtenStatusUpdateSchema>;
export type BulkWrittenStatusUpdateInput = z.infer<typeof bulkWrittenStatusUpdateSchema>;


export const popupAudienceSchema = z.enum([
  "ALL",
  "LOGGED_OUT_ONLY",
  "LOGGED_IN_ONLY",
]);

export const popupPageRuleSchema = z.enum(["ALL", "HOME", "SPECIFIC_PATHS"]);

export const popupAnimationSchema = z.enum([
  "FADE",
  "ZOOM",
  "SLIDE_UP",
  "SLIDE_DOWN",
  "NONE",
]);

export type PopupAudience = z.infer<typeof popupAudienceSchema>;
export type PopupPageRule = z.infer<typeof popupPageRuleSchema>;
export type PopupAnimation = z.infer<typeof popupAnimationSchema>;

const popupBaseSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(200),
  active: z.boolean().default(true),
  link: z.string().trim().max(2000).default(""),
  landscapeMediaId: z.number().int().positive().nullish(),
  portraitMediaId: z.number().int().positive().nullish(),
  scheduleEnabled: z.boolean().default(false),
  scheduledOpeningTime: z.string().datetime().nullish(),
  scheduledClosingTime: z.string().datetime().nullish(),
  audience: popupAudienceSchema.default("ALL"),
  pageRule: popupPageRuleSchema.default("ALL"),
  includePaths: z
    .array(
      z
        .string()
        .trim()
        .min(1, "Path is required")
        .max(300, "Path is too long")
        .startsWith("/", "Path must start with /"),
    )
    .max(100, "Too many paths (max 100)")
    .default([]),
  animation: popupAnimationSchema.default("FADE"),
});

const popupScheduleRefinement = (
  data: {
    scheduleEnabled?: boolean;
    scheduledOpeningTime?: string | null;
    scheduledClosingTime?: string | null;
  },
) => {
  if (
    data.scheduleEnabled &&
    data.scheduledOpeningTime &&
    data.scheduledClosingTime
  ) {
    return (
      new Date(data.scheduledOpeningTime) < new Date(data.scheduledClosingTime)
    );
  }
  return true;
};

const popupScheduleMessage = {
  message: "Opening time must be before closing time",
  path: ["scheduledClosingTime"],
};

export const popupSchema = popupBaseSchema.refine(
  popupScheduleRefinement,
  popupScheduleMessage,
);

export const popupUpdateSchema = popupBaseSchema
  .partial()
  .refine(popupScheduleRefinement, popupScheduleMessage);

export type PopupInput = z.infer<typeof popupSchema>;
export type PopupUpdateInput = z.infer<typeof popupUpdateSchema>;

// ==========================================
// Grammar System Validation Schemas
// ==========================================

export const grammarDifficultyEnumSchema = z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]);
export const grammarRuleStatusEnumSchema = z.enum(["PENDING", "APPROVED", "REJECTED"]);

export const sentenceRoleSchema = z
  .object({
    role: z.string().trim().optional().default(""),
    roleEn: z.string().trim().optional().default(""),
    banglaRole: z.string().trim().optional().default(""),
    roleBn: z.string().trim().optional().default(""),
    explanation: z.string().trim().optional().default(""),
    targetWord: z.string().trim().optional().default(""),
    example: z.string().trim().optional().default(""),
    exampleSentence: z.string().trim().optional().default(""),
  })
  .passthrough();

export const keyTypeSchema = z
  .object({
    name: z.string().trim().optional().default(""),
    nameEn: z.string().trim().optional().default(""),
    bangla: z.string().trim().optional().default(""),
    nameBn: z.string().trim().optional().default(""),
    description: z.string().trim().optional().default(""),
    descriptionEn: z.string().trim().optional().default(""),
    descriptionBn: z.string().trim().optional().default(""),
    examples: z.array(z.string().trim()).default([]),
  })
  .passthrough();

export const identificationHacksSchema = z
  .object({
    questionHooks: z.array(z.string().trim()).default([]),
    suffixClues: z.array(z.string().trim()).default([]),
    positionRule: z.string().trim().default(""),
    questionEn: z.string().trim().optional().default(""),
    questionBn: z.string().trim().optional().default(""),
    clueEn: z.string().trim().optional().default(""),
    clueBn: z.string().trim().optional().default(""),
    suffixes: z.array(z.string().trim()).optional().default([]),
  })
  .passthrough();

export const commonTrapSchema = z
  .object({
    misconception: z.string().trim().default(""),
    reality: z.string().trim().default(""),
    testSentence: z.string().trim().default(""),
    explanation: z.string().trim().default(""),
    titleEn: z.string().trim().optional().default(""),
    titleBn: z.string().trim().optional().default(""),
    incorrect: z.string().trim().optional().default(""),
    correct: z.string().trim().optional().default(""),
    explanationEn: z.string().trim().optional().default(""),
    explanationBn: z.string().trim().optional().default(""),
  })
  .passthrough();

export const grammarRuleItemSchema = z
  .object({
    ruleEn: z.string().trim().min(1, "Rule in English is required"),
    ruleBn: z.string().trim().min(1, "Rule in Bangla is required"),
    note: z.string().trim().optional().default(""),
    detailsEn: z.string().trim().optional(),
    detailsBn: z.string().trim().optional(),
    exampleEn: z.string().trim().optional(),
    exampleBn: z.string().trim().optional(),
  })
  .passthrough();

export const grammarExampleItemSchema = z
  .object({
    id: z.string().optional(),
    en: z.string().trim().optional().default(""),
    bn: z.string().trim().optional().default(""),
    sentenceEn: z.string().trim().optional().default(""),
    sentenceBn: z.string().trim().optional().default(""),
    explanation: z.string().trim().optional().default(""),
    noteEn: z.string().trim().optional().default(""),
    noteBn: z.string().trim().optional().default(""),
    badge: z.string().trim().optional().default(""),
    highlights: z.union([z.array(z.string().trim()), z.string().trim()]).optional().default([]),
  })
  .passthrough();

export const grammarComparisonItemSchema = z
  .object({
    id: z.string().optional(),
    conceptA: z.string().trim().optional().default(""),
    conceptB: z.string().trim().optional().default(""),
    contrastEn: z.string().trim().optional().default(""),
    contrastBn: z.string().trim().optional().default(""),
    incorrect: z.string().trim().optional().default(""),
    correct: z.string().trim().optional().default(""),
    explanationEn: z.string().trim().optional().default(""),
    explanationBn: z.string().trim().optional().default(""),
  })
  .passthrough();

export const grammarMistakeItemSchema = z
  .object({
    id: z.string().optional(),
    incorrect: z.string().trim().optional().default(""),
    correct: z.string().trim().optional().default(""),
    reasonEn: z.string().trim().optional().default(""),
    reasonBn: z.string().trim().optional().default(""),
    mistakeEn: z.string().trim().optional().default(""),
    whyEn: z.string().trim().optional().default(""),
    whyBn: z.string().trim().optional().default(""),
    correctionEn: z.string().trim().optional().default(""),
    correctionBn: z.string().trim().optional().default(""),
  })
  .passthrough();

// Section Schema
export const grammarSectionSchema = z.object({
  slug: z.string().trim().min(1, "Section slug is required").regex(/^[a-z0-9-]+$/, "Slug must be lowercase alphanumeric with hyphens"),
  titleEn: z.string().trim().min(1, "English title is required"),
  titleBn: z.string().trim().min(1, "Bangla title is required"),
  descriptionEn: z.string().trim().default(""),
  descriptionBn: z.string().trim().default(""),
  icon: z.string().trim().default("Layers"),
  badgeText: z.string().trim().nullable().optional(),
  order: z.number().int().default(0),
  status: z.enum(["available", "coming-soon"]).default("available"),
  isPublished: z.boolean().default(true),
  hasLearningGuide: z.boolean().default(false),
  learningGuide: z.record(z.string(), z.any()).optional().default({}),
});

export const grammarSectionUpdateSchema = grammarSectionSchema.partial();

// Structured Grammar Item Schemas
export const whenUseItemSchema = z.object({
  t: z.string().trim().min(1, "Usage topic is required"),
  b: z.string().trim().min(1, "Bangla explanation is required"),
  e: z.string().trim().min(1, "Example sentence is required"),
});

export const patternItemSchema = z.object({
  k: z.string().trim().optional(),
  label: z.string().trim().min(1, "Pattern label is required"),
  f: z.string().trim().min(1, "Formula is required"),
  e: z.string().trim().min(1, "Example sentence is required"),
  b: z.string().trim().min(1, "Bangla translation is required"),
});

export const speakingItemSchema = z.object({
  f: z.string().trim().min(1, "Speaking frame is required"),
  e: z.string().trim().min(1, "Example is required"),
  m: z.string().trim().min(1, "Meaning is required"),
});

export const mistakeItemSchema = z.object({
  w: z.string().trim().min(1, "Wrong sentence is required"),
  r: z.string().trim().min(1, "Right sentence is required"),
  n: z.string().trim().min(1, "Explanation note is required"),
});

export const grammarQuizItemSchema = z.object({
  s: z.string().trim().min(1, "Situation is required"),
  q: z.string().trim().min(1, "Question is required"),
  o: z.array(z.string().trim()).min(2, "At least 2 options are required"),
  a: z.number().int().min(0, "Answer index must be >= 0"),
  why: z.string().trim().min(1, "Explanation is required"),
});

// Category Schema
export const grammarCategorySchema = z.object({
  slug: z.string().trim().min(1, "Category slug is required").regex(/^[a-z0-9-]+$/, "Slug must be lowercase alphanumeric with hyphens"),
  name: z.string().trim().min(1, "English name is required"),
  nameBn: z.string().trim().min(1, "Bangla name is required"),
  color: z.string().trim().default("#F26419"),
  desc: z.string().trim().default(""),
  topics: z.string().trim().default(""),
  icon: z.string().trim().default(""),
  order: z.number().int().default(0),
  isPublished: z.boolean().default(true),
});

export const grammarCategoryUpdateSchema = grammarCategorySchema.partial();

// Lesson Schema
export const grammarLessonSchema = z.object({
  slug: z.string().trim().min(1, "Lesson slug is required").regex(/^[a-z0-9-]+$/, "Slug must be lowercase alphanumeric with hyphens"),
  categoryId: z.number().int().positive("Category ID is required"),
  title: z.string().trim().min(1, "English title is required"),
  titleBn: z.string().trim().min(1, "Bangla title is required"),
  level: z.string().trim().default("A1"),
  mins: z.number().int().positive().default(4),
  order: z.number().int().default(0),
  isPublished: z.boolean().default(true),

  whenUse: z.array(whenUseItemSchema).default([]),
  patterns: z.array(patternItemSchema).default([]),
  speaking: z.array(speakingItemSchema).default([]),
  mistakes: z.array(mistakeItemSchema).default([]),
  quiz: z.array(grammarQuizItemSchema).default([]),
});

export const grammarLessonUpdateSchema = grammarLessonSchema.partial();

// Backward compatibility aliases
export const grammarRuleSchema = grammarLessonSchema;
export const grammarRuleUpdateSchema = grammarLessonUpdateSchema;
export const contributorCurriculumGrammarRuleSchema = grammarLessonSchema;

export const bulkGrammarLessonUpdateSchema = z.object({
  ids: z.array(z.number().int().positive()).min(1, "At least one lesson ID is required"),
  isPublished: z.boolean().optional(),
  categoryId: z.number().int().positive().optional(),
});
export const bulkGrammarRuleUpdateSchema = bulkGrammarLessonUpdateSchema;

export type WhenUseItemInput = z.infer<typeof whenUseItemSchema>;
export type PatternItemInput = z.infer<typeof patternItemSchema>;
export type SpeakingItemInput = z.infer<typeof speakingItemSchema>;
export type MistakeItemInput = z.infer<typeof mistakeItemSchema>;
export type GrammarQuizItemInput = z.infer<typeof grammarQuizItemSchema>;

export type GrammarCategoryInput = z.infer<typeof grammarCategorySchema>;
export type GrammarCategoryUpdateInput = z.infer<typeof grammarCategoryUpdateSchema>;
export type GrammarLessonInput = z.infer<typeof grammarLessonSchema>;
export type GrammarLessonUpdateInput = z.infer<typeof grammarLessonUpdateSchema>;
export type GrammarRuleInput = GrammarLessonInput;
export type GrammarRuleUpdateInput = GrammarLessonUpdateInput;
export type BulkGrammarRuleUpdateInput = z.infer<typeof bulkGrammarLessonUpdateSchema>;

export const contributorGrammarRuleSchema = z
  .object({
    title: z.string().trim().min(1, "Title is required").max(300, "Title must be 300 characters or fewer"),
    description: z
      .string()
      .trim()
      .min(1, "Description is required")
      .max(10000, "Description must be 10000 characters or fewer"),
    grammarCategoryId: z.number().int().positive("grammarCategoryId must be positive"),
    level: levelEnumSchema,
    examples: z
      .array(z.string().trim().min(1).max(1000))
      .max(100, "Too many examples (max 100)")
      .default([]),
    commonMistakes: z
      .array(z.string().trim().min(1).max(1000))
      .max(100, "Too many common mistakes (max 100)")
      .default([]),
    prerequisites: z
      .array(z.number().int().positive("prerequisite id must be positive"))
      .max(100, "Too many prerequisites (max 100)")
      .default([]),
    status: grammarRuleStatusEnumSchema.optional(),
  })
  .strict();

export const contributorGrammarRuleUpdateSchema = contributorGrammarRuleSchema.partial();
export const contributorGrammarRuleContributorUpdateSchema = contributorGrammarRuleSchema
  .omit({ status: true })
  .strict();

export const contributorGrammarRulesArraySchema = z
  .array(contributorGrammarRuleSchema)
  .min(1, "At least one grammar rule is required")
  .max(10_000, "Too many grammar rules in one file (max 10000)");

export const grammarRuleStatusUpdateSchema = z.object({
  ids: z
    .array(z.number().int().positive("id must be positive"))
    .min(1, "At least one id is required")
    .max(1000, "Too many ids (max 1000)"),
  status: grammarRuleStatusEnumSchema,
});

export const grammarRuleContributorUpdateSchema = contributorGrammarRuleContributorUpdateSchema;
export const grammarRulesArraySchema = contributorGrammarRulesArraySchema;

export type ContributorGrammarRuleInput = z.infer<typeof contributorGrammarRuleSchema>;
export type ContributorGrammarRuleUpdateInput = z.infer<typeof contributorGrammarRuleUpdateSchema>;
export type ContributorGrammarRuleContributorUpdateInput = z.infer<
  typeof contributorGrammarRuleContributorUpdateSchema
>;
export type GrammarRuleContributorUpdateInput = ContributorGrammarRuleContributorUpdateInput;
export type GrammarRuleStatusUpdateInput = z.infer<typeof grammarRuleStatusUpdateSchema>;

const routineItemTargetSchema = z
  .object({
    enabled: z.boolean(),
    target: z.number().int().min(1).max(500),
  })
  .strict();

export const dailyRoutineUpdateSchema = z
  .object({
    timezone: z.string().trim().min(1).max(64).optional(),
    targets: z
      .object({
        words: routineItemTargetSchema,
        quizQuestions: routineItemTargetSchema,
        grammarRules: routineItemTargetSchema,
        dailyPractice: routineItemTargetSchema,
      })
      .strict(),
  })
  .strict();

export type DailyRoutineUpdateInput = z.infer<typeof dailyRoutineUpdateSchema>;

export const NOTE_COLORS = [
  "amber",
  "rose",
  "sky",
  "emerald",
  "violet",
  "slate",
] as const;

export const noteColorSchema = z.enum(NOTE_COLORS);

export const noteTagSchema = z.string().trim().min(1).max(24);
export const noteTagsSchema = z.array(noteTagSchema).max(12);

const noteContentSchema = z.string().max(200_000, "Note content is too long");
const noteTitleSchema = z.string().trim().max(200, "Title is too long");

export const noteCreateSchema = z
  .object({
    title: noteTitleSchema.default(""),
    content: noteContentSchema.default(""),
    tags: noteTagsSchema.default([]),
    color: noteColorSchema.default("amber"),
    isPinned: z.boolean().default(false),
  })
  .strict();

export const noteUpdateSchema = z
  .object({
    title: noteTitleSchema.optional(),
    content: noteContentSchema.optional(),
    tags: noteTagsSchema.optional(),
    color: noteColorSchema.optional(),
    isPinned: z.boolean().optional(),
    isArchived: z.boolean().optional(),
  })
  .strict();

export const noteFilterSchema = z.enum([
  "all",
  "pinned",
  "archived",
  "trash",
]);

export const noteListQuerySchema = z
  .object({
    search: z.string().trim().max(100).optional(),
    tag: z.string().trim().max(24).optional(),
    filter: noteFilterSchema.default("all"),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(60).default(30),
  })
  .strict();

export type NoteCreateInput = z.infer<typeof noteCreateSchema>;
export type NoteUpdateInput = z.infer<typeof noteUpdateSchema>;
export type NoteFilter = z.infer<typeof noteFilterSchema>;
export type NoteListQueryInput = z.infer<typeof noteListQuerySchema>;
export type NoteColor = z.infer<typeof noteColorSchema>;

export const conversationLevelSchema = z.enum(["beginner", "intermediate"]);
export const conversationToneSchema = z.enum(["casual", "formal", "neutral", "religious"]);

export const conversationSchema = z.object({
  category: z.string().trim().min(1, "Category is required"),
  slug: z
    .string()
    .trim()
    .min(1, "Slug is required")
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens only"),
  level: conversationLevelSchema.default("beginner"),
  tone: conversationToneSchema.default("neutral"),
  tags: z.array(z.string().trim().min(1)).min(1, "Add at least one tag"),
  english: z.string().trim().min(1, "English phrase is required"),
  bangla: z.string().trim().min(1, "Bangla meaning is required"),
  pronunciation: z.string().trim().min(1, "Pronunciation is required"),
  replies: z.array(z.string().trim().min(1)).min(1, "Add at least one reply"),
  usageNote: z.string().trim().min(1, "Usage note is required"),
  avoidNote: z.string().trim().min(1, "Avoid note is required"),
  isCommon: z.boolean().default(true),
});

export const conversationUpdateSchema = conversationSchema.partial();
export type ConversationInput = z.infer<typeof conversationSchema>;
export type ConversationUpdateInput = z.infer<typeof conversationUpdateSchema>;
