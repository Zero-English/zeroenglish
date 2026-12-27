import type { AxiosInstance } from "axios";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { IntegrationFixtures, disconnectFixtures } from "../../../../../../helpers/fixtures";
import { publicApi } from "../../../../../../helpers/http";

const fixtures = new IntegrationFixtures();
let userApi: AxiosInstance;
let otherUserApi: AxiosInstance;
let adminApi: AxiosInstance;
let resultId: number;

describe("GET /api/v1/quiz/results/:id", () => {
    beforeAll(async () => {
        const user = await fixtures.createUser("user", "result-id-owner");
        userApi = user.api;
        otherUserApi = (await fixtures.createUser("user", "result-id-other")).api;
        adminApi = (await fixtures.createUser("admin", "result-id-admin")).api;

        const created = await userApi.post("/api/v1/quiz/results", {
            title: fixtures.unique("single-result"),
            quizType: "ENGLISH_TO_BANGLA",
            questionCount: 2,
            levels: ["A1"],
            timePerQuestion: 20,
            timeTotalQuiz: 40,
            correctAnswers: 1,
            scoreInPercent: 50,
            totalScore: 1,
        });
        expect(created.status).toBe(201);
        resultId = created.data.data.id;
    }, 60000);

    afterAll(async () => {
        await fixtures.cleanup();
        await disconnectFixtures();
    });

    test("requires authentication and a valid result id", async () => {
        const unauth = await publicApi.get(`/api/v1/quiz/results/${resultId}`);
        expect(unauth.status).toBe(401);

        const invalid = await userApi.get("/api/v1/quiz/results/abc");
        expect(invalid.status).toBe(400);
        expect(invalid.data.message).toBe("Invalid result id");

        const missing = await userApi.get("/api/v1/quiz/results/2147483647");
        expect(missing.status).toBe(404);
        expect(missing.data.message).toBe("Combined exam result not found");
    });

    test("allows owner and admin but hides other users' results", async () => {
        const [owner, other, admin] = await Promise.all([
            userApi.get(`/api/v1/quiz/results/${resultId}`),
            otherUserApi.get(`/api/v1/quiz/results/${resultId}`),
            adminApi.get(`/api/v1/quiz/results/${resultId}`),
        ]);
        expect(owner.status).toBe(200);
        expect(owner.data).toMatchObject({
            success: true,
            message: "Combined exam result fetched successfully",
            data: { id: resultId, correctAnswers: 1 },
        });
        expect(other.status).toBe(404);
        expect(admin.status).toBe(200);
        expect(admin.data.data.id).toBe(resultId);
    });
});
