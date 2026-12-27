import type { AxiosInstance } from "axios";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { IntegrationFixtures, disconnectFixtures } from "../../../../../helpers/fixtures";
import { publicApi } from "../../../../../helpers/http";

const fixtures = new IntegrationFixtures();
let userApi: AxiosInstance;
let adminApi: AxiosInstance;
let userId: number;
let resultId: number;

describe("/api/v1/quiz/results", () => {
    beforeAll(async () => {
        const user = await fixtures.createUser("user", "results-user");
        userApi = user.api;
        userId = user.user.id;
        adminApi = (await fixtures.createUser("admin", "results-admin")).api;
    }, 60000);

    afterAll(async () => {
        await fixtures.cleanup();
        await disconnectFixtures();
    });

    test("requires authentication for GET and POST", async () => {
        const [getRes, postRes] = await Promise.all([
            publicApi.get("/api/v1/quiz/results"),
            publicApi.post("/api/v1/quiz/results", {}),
        ]);
        for (const response of [getRes, postRes]) {
            expect(response.status).toBe(401);
            expect(response.data).toMatchObject({ success: false, data: null });
        }
    });

    test("validates payloads, rejects exam results and inconsistent scores", async () => {
        const invalid = await userApi.post("/api/v1/quiz/results", {
            quizType: "ENGLISH_TO_BANGLA",
        });
        expect(invalid.status).toBe(400);
        expect(invalid.data.message).toContain("Validation failed");

        const examResult = await userApi.post("/api/v1/quiz/results", {
            examId: 1,
            quizType: "ENGLISH_TO_BANGLA",
            questionCount: 2,
            levels: ["A1"],
            timePerQuestion: 20,
            timeTotalQuiz: 40,
            correctAnswers: 1,
            scoreInPercent: 50,
            totalScore: 1,
        });
        expect(examResult.status).toBe(403);
        expect(examResult.data.message).toBe(
            "Exam results must be submitted via the exam submit endpoint",
        );

        const forged = await userApi.post("/api/v1/quiz/results", {
            quizType: "ENGLISH_TO_BANGLA",
            questionCount: 2,
            levels: ["A1"],
            timePerQuestion: 20,
            timeTotalQuiz: 40,
            correctAnswers: 2,
            scoreInPercent: 100,
            totalScore: 1,
        });
        expect(forged.status).toBe(400);
        expect(forged.data.message).toBe("Invalid score values");
    });

    test("records idempotent results and enforces admin-only userId filtering", async () => {
        const payload = {
            clientId: fixtures.unique("result-client"),
            title: fixtures.unique("practice-result"),
            mode: "PRACTICE",
            quizType: "ENGLISH_TO_BANGLA",
            questionCount: 2,
            levels: ["A1"],
            timePerQuestion: 20,
            timeTotalQuiz: 40,
            correctAnswers: 1,
            scoreInPercent: 50,
            totalScore: 1,
        };
        const created = await userApi.post("/api/v1/quiz/results", payload);
        expect(created.status).toBe(201);
        expect(created.data).toMatchObject({
            success: true,
            message: "Combined exam result recorded successfully",
            data: { title: payload.title, correctAnswers: 1, scoreInPercent: 50 },
        });
        resultId = created.data.data.id;

        const duplicate = await userApi.post("/api/v1/quiz/results", payload);
        expect(duplicate.status).toBe(201);
        expect(duplicate.data).toMatchObject({
            success: true,
            message: "Combined exam result already recorded (idempotent)",
            data: { id: resultId },
        });

        const list = await userApi.get("/api/v1/quiz/results");
        expect(list.status).toBe(200);
        expect(list.data).toMatchObject({
            success: true,
            message: "Combined exam results fetched successfully",
        });
        expect(list.data.data).toEqual(
            expect.arrayContaining([expect.objectContaining({ id: resultId })]),
        );

        const forbiddenFilter = await userApi.get("/api/v1/quiz/results", {
            params: { userId },
        });
        expect(forbiddenFilter.status).toBe(403);

        const invalidFilter = await adminApi.get("/api/v1/quiz/results", {
            params: { userId: "abc" },
        });
        expect(invalidFilter.status).toBe(400);
        expect(invalidFilter.data.message).toBe("Invalid user id");

        const adminFilter = await adminApi.get("/api/v1/quiz/results", {
            params: { userId },
        });
        expect(adminFilter.status).toBe(200);
        expect(adminFilter.data.data).toEqual(
            expect.arrayContaining([expect.objectContaining({ id: resultId })]),
        );
    });
});
