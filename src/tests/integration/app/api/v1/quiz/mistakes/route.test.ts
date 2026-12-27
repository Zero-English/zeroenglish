import type { AxiosInstance } from "axios";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { IntegrationFixtures, disconnectFixtures } from "../../../../../helpers/fixtures";
import { publicApi } from "../../../../../helpers/http";

const fixtures = new IntegrationFixtures();
let userApi: AxiosInstance;
let wrongQuestionId: number;
let correctQuestionId: number;

describe("GET /api/v1/quiz/mistakes", () => {
    beforeAll(async () => {
        const user = await fixtures.createUser("user", "mistakes-user");
        userApi = user.api;
        wrongQuestionId = (await fixtures.createApprovedQuestion(user.user.id)).id;
        correctQuestionId = (await fixtures.createApprovedQuestion(user.user.id)).id;

        const result = await userApi.post("/api/v1/quiz/results", {
            title: fixtures.unique("mistakes-quiz"),
            mode: "PRACTICE",
            quizType: "ENGLISH_TO_BANGLA",
            questionCount: 2,
            levels: ["A1"],
            timePerQuestion: 20,
            timeTotalQuiz: 40,
            correctAnswers: 1,
            scoreInPercent: 50,
            totalScore: 1,
            correctQuestionIds: [correctQuestionId],
            incorrectQuestionIds: [wrongQuestionId],
        });
        expect(result.status).toBe(201);
    }, 60000);

    afterAll(async () => {
        await fixtures.cleanup();
        await disconnectFixtures();
    });

    test("requires authentication", async () => {
        const response = await publicApi.get("/api/v1/quiz/mistakes");
        expect(response.status).toBe(401);
        expect(response.data).toMatchObject({ success: false, data: null });
    });

    test("aggregates incorrect questions from past results", async () => {
        const response = await userApi.get("/api/v1/quiz/mistakes");
        expect(response.status).toBe(200);
        expect(response.data).toMatchObject({
            success: true,
            message: "Mistake bank fetched successfully",
            data: {
                totalMistakeQuestions: 1,
                unresolvedQuestionsCount: 1,
                masteredQuestionsCount: 0,
            },
        });
        expect(response.data.data.questions).toEqual(
            expect.arrayContaining([
                expect.objectContaining({ id: wrongQuestionId, isResolved: false, mistakeCount: 1 }),
            ]),
        );
    });
});
