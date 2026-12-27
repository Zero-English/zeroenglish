import { randomUUID } from "node:crypto";
import type { Prisma } from "../../../../generated/prisma/client";
import { createSessionToken, sessionCookieHeader } from "./auth";
import { createTestUser, deleteTestUsers, prisma } from "./db";
import { createApi } from "./http";

export type IntegrationRole = "user" | "admin" | "contributor";

/**
 * Per-test-file fixture factory. Every user, word and question gets a unique
 * suffix so test files can safely share the same test database while running in
 * parallel. Call `cleanup()` in `afterAll` to remove all tracked records.
 */
export class IntegrationFixtures {
    readonly suffix = randomUUID().slice(0, 8);
    private readonly userIds: number[] = [];
    private readonly quizTypeIds: number[] = [];

    unique(prefix: string): string {
        return `${prefix}-${this.suffix}-${randomUUID().slice(0, 6)}`;
    }

    async createUser(role: IntegrationRole = "user", prefix = "it") {
        const name = this.unique(`${prefix}-${role}`);
        const email = `${name}@example.test`;
        const user = await createTestUser({ name, email, role });
        this.userIds.push(user.id);

        const token = await createSessionToken({
            sub: String(user.id),
            role,
            name: user.name,
            email: user.email,
        });
        return { user, api: createApi(sessionCookieHeader(token)), token };
    }

    async createQuizType(name = this.unique("TYPE")) {
        const quizType = await prisma.quizType.create({ data: { name } });
        this.quizTypeIds.push(quizType.id);
        return quizType;
    }

    wordPayload(prefix = "word", overrides: Record<string, unknown> = {}) {
        const name = this.unique(prefix);
        return {
            word: name,
            meaningBn: [`অর্থ-${name}`],
            synonyms: [`synonym-${name}`],
            antonyms: [`antonym-${name}`],
            definitionEn: `English definition for ${name}`,
            definitionBn: `Bangla definition for ${name}`,
            examplesEn: [`Example sentence with ${name}.`],
            examplesBn: [`${name} example`],
            level: "A1",
            category: "IntegrationTest",
            wordType: ["noun"],
            ...overrides,
        };
    }

    async createApprovedWord(
        addedByUserId: number,
        overrides: Record<string, unknown> = {},
    ) {
        return prisma.word.create({
            data: {
                ...this.wordPayload("word", overrides),
                isPending: false,
                addedByUserId,
            } as Prisma.WordUncheckedCreateInput,
        });
    }

    async createPendingWord(
        addedByUserId: number,
        overrides: Record<string, unknown> = {},
    ) {
        return prisma.word.create({
            data: {
                ...this.wordPayload("pending-word", overrides),
                isPending: true,
                addedByUserId,
            } as Prisma.WordUncheckedCreateInput,
        });
    }

    questionPayload(
        prefix = "question",
        quizType = "ENGLISH_TO_BANGLA",
        overrides: Record<string, unknown> = {},
    ) {
        const questionText = this.unique(prefix);
        return {
            quizType,
            questionText,
            options: [`${questionText}-a`, `${questionText}-b`, `${questionText}-c`],
            difficultyLevel: "EASY",
            answer: `${questionText}-a`,
            explanation: `Explanation for ${questionText}`,
            ...overrides,
        };
    }

    async createApprovedQuestion(
        addedByUserId: number,
        quizTypeName = "ENGLISH_TO_BANGLA",
        overrides: Record<string, unknown> = {},
    ) {
        const quizType = await prisma.quizType.findUniqueOrThrow({
            where: { name: quizTypeName },
        });
        const payload = this.questionPayload("question", quizTypeName, overrides);

        return prisma.quizQuestion.create({
            data: {
                quizTypeId: quizType.id,
                questionText: payload.questionText,
                options: payload.options,
                difficultyLevel: payload.difficultyLevel,
                answer: payload.answer,
                explanation: payload.explanation,
                isPending: false,
                class: ["Class6"],
                addedByUserId,
            } as Prisma.QuizQuestionUncheckedCreateInput,
        });
    }

    examPayload(overrides: Record<string, unknown> = {}) {
        return {
            title: this.unique("exam"),
            mode: "PRACTICE",
            levels: ["A1"],
            questionIds: [] as number[],
            timePerQuestion: 20,
            scheduleEnabled: false,
            ...overrides,
        };
    }

    async cleanup(): Promise<void> {
        // Exam titles are generated with `unique()` so every fixture run can
        // remove only its own rows even for records created through the API.
        await prisma.quizExam.deleteMany({
            where: { title: { contains: this.suffix } },
        });
        if (this.userIds.length > 0) {
            await deleteTestUsers(this.userIds);
        }
        await prisma.quizQuestion.deleteMany({
            where: {
                OR: [
                    { questionText: { contains: this.suffix } },
                    { quizTypeId: { in: this.quizTypeIds } },
                ],
            },
        });
        await prisma.word.deleteMany({
            where: { word: { contains: this.suffix } },
        });
        await prisma.quizType.deleteMany({
            where: {
                OR: [
                    { id: { in: this.quizTypeIds } },
                    { name: { contains: this.suffix } },
                ],
            },
        });
    }
}

export function jsonBulkFile(rows: unknown): FormData {
    const formData = new FormData();
    formData.append(
        "file",
        new Blob([JSON.stringify(rows)], { type: "application/json" }),
        "bulk.json",
    );
    return formData;
}

export async function disconnectFixtures(): Promise<void> {
    const { disconnectTestPrisma } = await import("./db");
    await disconnectTestPrisma();
}
