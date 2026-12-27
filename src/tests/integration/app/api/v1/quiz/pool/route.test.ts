import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { IntegrationFixtures, disconnectFixtures } from "../../../../../helpers/fixtures";
import { publicApi } from "../../../../../helpers/http";

const fixtures = new IntegrationFixtures();
let wordIds: number[];

describe("GET /api/v1/quiz/pool", () => {
    beforeAll(async () => {
        const admin = await fixtures.createUser("admin", "pool-admin");
        const words = await Promise.all([
            fixtures.createApprovedWord(admin.user.id, { level: "A1" }),
            fixtures.createApprovedWord(admin.user.id, { level: "A1" }),
            fixtures.createApprovedWord(admin.user.id, { level: "B2" }),
        ]);
        wordIds = words.map((w) => w.id);
    }, 60000);

    afterAll(async () => {
        await fixtures.cleanup();
        await disconnectFixtures();
    });

    test("validates quizType and filters", async () => {
        const response = await publicApi.get("/api/v1/quiz/pool", {
            params: { quizType: "invalid_type" },
        });
        expect(response.status).toBe(400);
        expect(response.data).toMatchObject({ success: false, data: null });
        expect(response.data.message).toContain("Validation failed");
    });

    test("counts available questions for scoped words and levels", async () => {
        const all = await publicApi.get("/api/v1/quiz/pool", {
            params: { quizType: "english_to_bangla", wordIds: wordIds.join(",") },
        });
        expect(all.status).toBe(200);
        expect(all.data).toMatchObject({
            success: true,
            message: "Quiz pool count fetched successfully",
            data: { maxCount: 3 },
        });

        const levelScoped = await publicApi.get("/api/v1/quiz/pool", {
            params: {
                quizType: "english_to_bangla",
                wordIds: wordIds.join(","),
                levels: "A1",
            },
        });
        expect(levelScoped.status).toBe(200);
        expect(levelScoped.data.data.maxCount).toBe(2);

        const excluded = await publicApi.get("/api/v1/quiz/pool", {
            params: {
                quizType: "english_to_bangla",
                wordIds: wordIds.join(","),
                excludeWordIds: String(wordIds[0]),
            },
        });
        expect(excluded.status).toBe(200);
        expect(excluded.data.data.maxCount).toBe(2);

        const synonyms = await publicApi.get("/api/v1/quiz/pool", {
            params: { quizType: "synonym", wordIds: wordIds.join(",") },
        });
        expect(synonyms.status).toBe(200);
        expect(synonyms.data.data.maxCount).toBe(3);
    });
});
