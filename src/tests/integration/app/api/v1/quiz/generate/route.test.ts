import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { IntegrationFixtures, disconnectFixtures } from "../../../../../helpers/fixtures";
import { publicApi } from "../../../../../helpers/http";

const fixtures = new IntegrationFixtures();
let wordIds: number[];

describe("POST /api/v1/quiz/generate", () => {
    beforeAll(async () => {
        const admin = await fixtures.createUser("admin", "generate-admin");
        const words = await Promise.all([
            fixtures.createApprovedWord(admin.user.id),
            fixtures.createApprovedWord(admin.user.id),
            fixtures.createApprovedWord(admin.user.id),
        ]);
        wordIds = words.map((w) => w.id);
    }, 60000);

    afterAll(async () => {
        await fixtures.cleanup();
        await disconnectFixtures();
    });

    test("rejects invalid JSON and invalid payloads", async () => {
        const invalid = await publicApi.post("/api/v1/quiz/generate", {
            quizType: "unknown",
            quantity: 1,
        });
        expect(invalid.status).toBe(400);
        expect(invalid.data).toMatchObject({ success: false, data: null });

        const badQuantity = await publicApi.post("/api/v1/quiz/generate", {
            quizType: "english_to_bangla",
            quantity: 0,
        });
        expect(badQuantity.status).toBe(400);
        expect(badQuantity.data.message).toContain("Validation failed at \"quantity\"");
    });

    test("generates questions for scoped words", async () => {
        const response = await publicApi.post("/api/v1/quiz/generate", {
            quizType: "english_to_bangla",
            levels: [],
            quantity: 2,
            useAllQuestions: false,
            wordIds,
        });
        expect(response.status).toBe(200);
        expect(response.data).toMatchObject({
            success: true,
            message: "Quiz questions generated successfully",
            data: { maxCount: 3 },
        });
        expect(response.data.data.questions).toHaveLength(2);
        expect(response.data.data.questions[0]).toMatchObject({
            word: expect.objectContaining({ id: expect.any(Number) }),
            options: expect.arrayContaining([expect.objectContaining({ correct: true })]),
        });

        const useAll = await publicApi.post("/api/v1/quiz/generate", {
            quizType: "synonym",
            levels: [],
            quantity: 1,
            useAllQuestions: true,
            wordIds,
        });
        expect(useAll.status).toBe(200);
        expect(useAll.data.data.questions).toHaveLength(3);
        expect(useAll.data.data.maxCount).toBe(3);
    });
});
