import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { IntegrationFixtures, disconnectFixtures } from "../../../../../helpers/fixtures";
import { publicApi } from "../../../../../helpers/http";

const fixtures = new IntegrationFixtures();
let approvedId: number;
let pendingQuestionText: string;

describe("GET /api/v1/quiz/quick", () => {
    beforeAll(async () => {
        const admin = await fixtures.createUser("admin", "quick-admin");
        approvedId = (await fixtures.createApprovedQuestion(admin.user.id)).id;
        const payload = fixtures.questionPayload("pending-quick");
        pendingQuestionText = payload.questionText;
        await admin.api.post("/api/v1/quiz", payload);
    }, 60000);

    afterAll(async () => {
        await fixtures.cleanup();
        await disconnectFixtures();
    });

    test("returns approved questions and respects limit", async () => {
        const response = await publicApi.get("/api/v1/quiz/quick", {
            params: { limit: 100 },
        });
        expect(response.status).toBe(200);
        expect(response.data).toMatchObject({
            success: true,
            message: "Quick quiz questions fetched successfully",
        });
        expect(response.data.data).toEqual(
            expect.arrayContaining([expect.objectContaining({ id: approvedId })]),
        );
        expect(JSON.stringify(response.data.data)).not.toContain(pendingQuestionText);

        const limited = await publicApi.get("/api/v1/quiz/quick", { params: { limit: 1 } });
        expect(limited.status).toBe(200);
        expect(limited.data.data.length).toBeLessThanOrEqual(1);
    });
});
