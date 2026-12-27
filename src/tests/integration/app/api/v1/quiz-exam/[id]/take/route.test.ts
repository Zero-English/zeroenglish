import type { AxiosInstance } from "axios";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { IntegrationFixtures, disconnectFixtures } from "../../../../../../helpers/fixtures";
import { publicApi } from "../../../../../../helpers/http";

const fixtures = new IntegrationFixtures();
let adminApi: AxiosInstance;
let questionId: number;
let answer: string;
let openExamId: number;
let unscheduledExamId: number;
let futureExamId: number;
let closedExamId: number;

describe("GET /api/v1/quiz-exam/:id/take", () => {
    beforeAll(async () => {
        const admin = await fixtures.createUser("admin", "take-admin");
        adminApi = admin.api;
        const question = await fixtures.createApprovedQuestion(admin.user.id);
        questionId = question.id;
        answer = question.answer;
        const now = Date.now();

        const createExam = async (overrides: Record<string, unknown>) => {
            const response = await adminApi.post(
                "/api/v1/quiz-exam",
                fixtures.examPayload({ questionIds: [questionId], ...overrides }),
            );
            expect(response.status).toBe(201);
            return response.data.data.id as number;
        };

        openExamId = await createExam({
            scheduleEnabled: true,
            scheduledOpeningTime: new Date(now - 60_000).toISOString(),
            scheduledClosingTime: new Date(now + 3_600_000).toISOString(),
        });
        unscheduledExamId = await createExam({});
        futureExamId = await createExam({
            scheduleEnabled: true,
            scheduledOpeningTime: new Date(now + 3_600_000).toISOString(),
            scheduledClosingTime: new Date(now + 7_200_000).toISOString(),
        });
        closedExamId = await createExam({
            scheduleEnabled: true,
            scheduledOpeningTime: new Date(now - 7_200_000).toISOString(),
            scheduledClosingTime: new Date(now - 3_600_000).toISOString(),
        });
    }, 60000);

    afterAll(async () => {
        await fixtures.cleanup();
        await disconnectFixtures();
    });

    test("validates the exam id and availability window", async () => {
        const invalid = await publicApi.get("/api/v1/quiz-exam/abc/take");
        expect(invalid.status).toBe(400);
        expect(invalid.data.message).toBe("Invalid exam id");

        const missing = await publicApi.get("/api/v1/quiz-exam/2147483647/take");
        expect(missing.status).toBe(404);
        expect(missing.data.message).toBe("Exam not found");

        const unscheduled = await publicApi.get(`/api/v1/quiz-exam/${unscheduledExamId}/take`);
        expect(unscheduled.status).toBe(403);
        expect(unscheduled.data.message).toBe("This exam is not open");

        const future = await publicApi.get(`/api/v1/quiz-exam/${futureExamId}/take`);
        expect(future.status).toBe(403);
        expect(future.data.message).toBe("This exam is not currently available");

        const closed = await publicApi.get(`/api/v1/quiz-exam/${closedExamId}/take`);
        expect(closed.status).toBe(403);
        expect(closed.data.message).toBe("This exam is not currently available");
    });

    test("returns shuffled options without revealing the answer key", async () => {
        const response = await publicApi.get(`/api/v1/quiz-exam/${openExamId}/take`);
        expect(response.status).toBe(200);
        expect(response.data).toMatchObject({
            success: true,
            data: {
                id: openExamId,
                questionCount: 1,
                scheduledOpeningTime: expect.any(String),
                scheduledClosingTime: expect.any(String),
            },
        });
        expect(response.data.data.questions).toHaveLength(1);
        expect(response.data.data.questions[0]).toMatchObject({
            id: questionId,
            difficultyLevel: "EASY",
        });
        expect(response.data.data.questions[0].options).toEqual(
            expect.arrayContaining([answer]),
        );
        expect(response.data.data.questions[0]).not.toHaveProperty("answer");
    });
});
