import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { IntegrationFixtures, disconnectFixtures } from "../../../../../helpers/fixtures";
import { publicApi } from "../../../../../helpers/http";

const fixtures = new IntegrationFixtures();
let questionId: number;

describe("GET /api/v1/quiz/by-class", () => {
    beforeAll(async () => {
        const admin = await fixtures.createUser("admin", "by-class-admin");
        questionId = (
            await fixtures.createApprovedQuestion(admin.user.id, "ENGLISH_TO_BANGLA", {
                class: ["Class6"],
            })
        ).id;
        await fixtures.createApprovedQuestion(admin.user.id, "ENGLISH_TO_BANGLA", {
            class: ["SSC"],
        });
    }, 60000);

    afterAll(async () => {
        await fixtures.cleanup();
        await disconnectFixtures();
    });

    test("requires a class query parameter", async () => {
        const response = await publicApi.get("/api/v1/quiz/by-class");
        expect(response.status).toBe(400);
        expect(response.data).toMatchObject({
            success: false,
            message: "class query parameter is required",
        });
    });

    test("returns 404 for an unknown class", async () => {
        const response = await publicApi.get("/api/v1/quiz/by-class", {
            params: { class: "NotAClass" },
        });
        expect(response.status).toBe(404);
        expect(response.data).toMatchObject({
            success: false,
            message: 'Class "NotAClass" not found',
        });
    });

    test("returns approved questions for the requested class", async () => {
        const response = await publicApi.get("/api/v1/quiz/by-class", {
            params: { class: "Class6", limit: 10 },
        });
        expect(response.status).toBe(200);
        expect(response.data).toMatchObject({
            success: true,
            message: "Quiz questions fetched successfully",
        });
        expect(response.data.data).toEqual(
            expect.arrayContaining([
                expect.objectContaining({ id: questionId, quizType: "ENGLISH_TO_BANGLA" }),
            ]),
        );
        expect(response.data.data.length).toBeLessThanOrEqual(10);
    });
});
