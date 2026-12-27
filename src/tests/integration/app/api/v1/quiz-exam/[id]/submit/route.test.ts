import type { AxiosInstance } from "axios";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { IntegrationFixtures, disconnectFixtures } from "../../../../../../helpers/fixtures";
import { publicApi } from "../../../../../../helpers/http";

const fixtures = new IntegrationFixtures();
let userApi: AxiosInstance;
let questionIds: number[];
let answers: string[];
let practiceExamId: number;
let competitiveExamId: number;

describe("POST /api/v1/quiz-exam/:id/submit", () => {
    beforeAll(async () => {
        const admin = await fixtures.createUser("admin", "submit-admin");
        userApi = (await fixtures.createUser("user", "submit-user")).api;
        const questions = await Promise.all([
            fixtures.createApprovedQuestion(admin.user.id),
            fixtures.createApprovedQuestion(admin.user.id),
        ]);
        questionIds = questions.map((q) => q.id);
        answers = questions.map((q) => q.answer);
        const now = Date.now();

        const createExam = async (mode: string) => {
            const response = await admin.api.post(
                "/api/v1/quiz-exam",
                fixtures.examPayload({
                    mode,
                    questionIds,
                    scheduleEnabled: true,
                    scheduledOpeningTime: new Date(now - 60_000).toISOString(),
                    scheduledClosingTime: new Date(now + 3_600_000).toISOString(),
                }),
            );
            expect(response.status).toBe(201);
            return response.data.data.id as number;
        };
        practiceExamId = await createExam("PRACTICE");
        competitiveExamId = await createExam("WEEKLY");
    }, 60000);

    afterAll(async () => {
        await fixtures.cleanup();
        await disconnectFixtures();
    });

    test("requires authentication and validates id and payload", async () => {
        const unauth = await publicApi.post(`/api/v1/quiz-exam/${practiceExamId}/submit`, {
            answers: [],
        });
        expect(unauth.status).toBe(401);

        const invalidId = await userApi.post("/api/v1/quiz-exam/abc/submit", {
            answers: [],
        });
        expect(invalidId.status).toBe(400);
        expect(invalidId.data.message).toBe("Invalid exam id");

        const invalidBody = await userApi.post(`/api/v1/quiz-exam/${practiceExamId}/submit`, {
            answers: [{ questionId: -1, selectedOption: "" }],
        });
        expect(invalidBody.status).toBe(400);
        expect(invalidBody.data.message).toContain("Validation failed");

        const missing = await userApi.post("/api/v1/quiz-exam/2147483647/submit", {
            answers: [],
        });
        expect(missing.status).toBe(404);
        expect(missing.data.message).toBe("Exam not found");
    });

    test("grades server-side, deduplicates answers and is idempotent by clientId", async () => {
        const clientId = fixtures.unique("submit-client");
        const payload = {
            clientId,
            answers: [
                { questionId: questionIds[0], selectedOption: answers[0] },
                { questionId: questionIds[0], selectedOption: "wrong-ignored" },
                { questionId: questionIds[1], selectedOption: "wrong-option" },
            ],
        };
        const first = await userApi.post(`/api/v1/quiz-exam/${practiceExamId}/submit`, payload);
        expect(first.status).toBe(200);
        expect(first.data).toMatchObject({
            success: true,
            data: {
                correctAnswers: 1,
                totalScore: 1,
                scoreInPercent: 50,
                questionCount: 2,
                status: "SUBMITTED",
                isFirstAttempt: true,
            },
        });
        expect(first.data.data.review).toEqual([
            expect.objectContaining({
                questionId: questionIds[1],
                correctAnswer: answers[1],
                userAnswer: "wrong-option",
            }),
        ]);

        const repeat = await userApi.post(`/api/v1/quiz-exam/${practiceExamId}/submit`, payload);
        expect(repeat.status).toBe(200);
        expect(repeat.data.data.id).toBe(first.data.data.id);
    });

    test("withholds correct answers and caps attempts for competitive exams", async () => {
        const first = await userApi.post(`/api/v1/quiz-exam/${competitiveExamId}/submit`, {
            clientId: fixtures.unique("competitive-1"),
            answers: [{ questionId: questionIds[0], selectedOption: "wrong" }],
        });
        expect(first.status).toBe(200);
        expect(first.data.data.correctAnswers).toBe(0);
        expect(first.data.data.review).toEqual(
            expect.arrayContaining([
                expect.objectContaining({ correctAnswer: null }),
            ]),
        );

        const second = await userApi.post(`/api/v1/quiz-exam/${competitiveExamId}/submit`, {
            clientId: fixtures.unique("competitive-2"),
            answers: [{ questionId: questionIds[0], selectedOption: answers[0] }],
        });
        expect(second.status).toBe(200);
        expect(second.data.data.correctAnswers).toBe(1);

        const third = await userApi.post(`/api/v1/quiz-exam/${competitiveExamId}/submit`, {
            clientId: fixtures.unique("competitive-3"),
            answers: [],
        });
        expect(third.status).toBe(403);
        expect(third.data.message).toBe("Maximum attempts reached for this exam");
    });
});
