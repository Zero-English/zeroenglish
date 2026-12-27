import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { IntegrationFixtures, disconnectFixtures } from "../../../../../helpers/fixtures";
import { publicApi } from "../../../../../helpers/http";

const fixtures = new IntegrationFixtures();
let questionId: number;
let customTypeName: string;

describe("GET /api/v1/quiz/by-type", () => {
    beforeAll(async () => {
        const admin = await fixtures.createUser("admin", "by-type-admin");
        questionId = (await fixtures.createApprovedQuestion(admin.user.id, "SYNONYMS")).id;
        customTypeName = fixtures.unique("NO_SUCH_TYPE");
    }, 60000);

    afterAll(async () => {
        await fixtures.cleanup();
        await disconnectFixtures();
    });

    test("requires a quizType query parameter", async () => {
        const response = await publicApi.get("/api/v1/quiz/by-type");
        expect(response.status).toBe(400);
        expect(response.data).toMatchObject({
            success: false,
            message: "quizType query parameter is required",
        });
    });

    test("returns 404 for an unknown quiz type", async () => {
        const response = await publicApi.get("/api/v1/quiz/by-type", {
            params: { quizType: customTypeName },
        });
        expect(response.status).toBe(404);
        expect(response.data).toMatchObject({
            success: false,
            message: `Quiz type "${customTypeName}" not found`,
        });
    });

    test("returns approved questions for a known quiz type", async () => {
        const response = await publicApi.get("/api/v1/quiz/by-type", {
            params: { quizType: "SYNONYMS", limit: 10 },
        });
        expect(response.status).toBe(200);
        expect(response.data).toMatchObject({
            success: true,
            message: "Quiz questions fetched successfully",
        });
        expect(response.data.data).toEqual(
            expect.arrayContaining([expect.objectContaining({ id: questionId, quizType: "SYNONYMS" })]),
        );
        expect(response.data.data.length).toBeLessThanOrEqual(10);
    });
});
