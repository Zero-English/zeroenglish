import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { IntegrationFixtures, disconnectFixtures } from "../../../../../helpers/fixtures";
import { publicApi } from "../../../../../helpers/http";
import type { AxiosInstance } from "axios";

const fixtures = new IntegrationFixtures();
let userApi: AxiosInstance;
let wordIds: number[];
let wordName: string;
let questionId: number;
let questionText: string;

describe("/api/v1/quiz/daily", () => {
    beforeAll(async () => {
        const user = await fixtures.createUser("user", "daily-user");
        userApi = user.api;
        const words = await Promise.all(
            Array.from({ length: 5 }, () => fixtures.createApprovedWord(user.user.id)),
        );
        wordIds = words.map((w) => w.id);
        wordName = words[0].word;
        const question = await fixtures.createApprovedQuestion(
            user.user.id,
            "PREPOSITIONS",
        );
        questionId = question.id;
        questionText = question.questionText;
        // Approved grammar questions from more than one category make the
        // generated set independent of other test files' cleanup timing.
        await fixtures.createApprovedQuestion(user.user.id, "TRUE_FALSE");
        await fixtures.createApprovedQuestion(user.user.id, "IDIOMS_AND_PHRASES");
    }, 60000);

    afterAll(async () => {
        await fixtures.cleanup();
        await disconnectFixtures();
    });

    test("requires authentication", async () => {
        const [getRes, postRes] = await Promise.all([
            publicApi.get("/api/v1/quiz/daily"),
            publicApi.post("/api/v1/quiz/daily", {}),
        ]);
        for (const response of [getRes, postRes]) {
            expect(response.status).toBe(401);
            expect(response.data).toMatchObject({ success: false, data: null });
        }
    });

    test("validates submission payload", async () => {
        const response = await userApi.post("/api/v1/quiz/daily", {
            correctAnswers: 11,
            scoreInPercent: 80,
            totalScore: 8,
            timeTotalQuiz: 100,
        });
        expect(response.status).toBe(400);
        expect(response.data).toMatchObject({ success: false, data: null });
        expect(response.data.message).toContain("Validation failed at \"correctAnswers\"");
    });

    test("generates 10 personalized questions and accepts one submission per day", async () => {
        const questionsRes = await userApi.get("/api/v1/quiz/daily");
        expect(questionsRes.status).toBe(200);
        expect(questionsRes.data).toMatchObject({
            success: true,
            message: "Daily practice questions generated successfully",
            data: {
                completedToday: false,
                questionCount: 10,
                timePerQuestion: 20,
            },
        });
        const generated = questionsRes.data.data.questions as Array<{
            type: string;
            questionText: string;
            wordId?: number;
            questionId?: number;
        }>;
        expect(generated.length).toBeGreaterThan(0);
        expect(generated.length).toBeLessThanOrEqual(questionsRes.data.data.questionCount);
        expect(generated.filter((q) => q.type === "VOCABULARY").length).toBeLessThanOrEqual(5);
        expect(generated.filter((q) => q.type === "GRAMMAR").length).toBeLessThanOrEqual(5);
        expect(generated).toEqual(
            expect.arrayContaining([
                expect.objectContaining({ type: "VOCABULARY", wordId: wordIds[0] }),
                expect.objectContaining({ type: "GRAMMAR", questionId }),
            ]),
        );
        expect(generated.some((q) => q.questionText.includes(wordName))).toBe(true);
        expect(generated.some((q) => q.questionText === questionText)).toBe(true);

        const submit = await userApi.post("/api/v1/quiz/daily", {
            clientId: fixtures.unique("daily-client"),
            correctAnswers: 8,
            scoreInPercent: 80,
            totalScore: 8,
            timeTotalQuiz: 100,
            correctWordIds: [wordIds[0]],
            incorrectWordIds: [wordIds[1]],
            correctQuestionIds: [questionId],
            incorrectQuestionIds: [],
            levels: ["A1"],
        });
        expect(submit.status).toBe(201);
        expect(submit.data).toMatchObject({
            success: true,
            message: "Personalized Daily Practice completed successfully!",
            streak: expect.any(Number),
            data: { correctAnswers: 8, scoreInPercent: 80, title: "Personalized Daily Practice" },
        });
        expect(submit.data.streak).toBeGreaterThanOrEqual(1);

        const duplicate = await userApi.post("/api/v1/quiz/daily", {
            clientId: fixtures.unique("daily-client-2"),
            correctAnswers: 5,
            scoreInPercent: 50,
            totalScore: 5,
            timeTotalQuiz: 100,
            levels: ["A1"],
        });
        expect(duplicate.status).toBe(409);
        expect(duplicate.data).toMatchObject({
            success: false,
            alreadyCompleted: true,
            message: "Daily practice already completed today",
        });

        const afterSubmit = await userApi.get("/api/v1/quiz/daily");
        expect(afterSubmit.status).toBe(200);
        expect(afterSubmit.data).toMatchObject({
            success: true,
            message: "Today's daily practice has already been completed.",
            data: {
                completedToday: true,
                todayResult: { scoreInPercent: 80 },
            },
        });
    });
});
