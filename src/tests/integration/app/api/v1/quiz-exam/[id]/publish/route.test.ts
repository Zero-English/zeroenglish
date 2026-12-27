import type { AxiosInstance } from "axios";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { IntegrationFixtures, disconnectFixtures } from "../../../../../../helpers/fixtures";
import { publicApi } from "../../../../../../helpers/http";

const fixtures = new IntegrationFixtures();
let adminApi: AxiosInstance;
let userApi: AxiosInstance;
let examId: number;

describe("PATCH /api/v1/quiz-exam/:id/publish", () => {
    beforeAll(async () => {
        const admin = await fixtures.createUser("admin", "publish-admin");
        adminApi = admin.api;
        userApi = (await fixtures.createUser("user", "publish-user")).api;
        const question = await fixtures.createApprovedQuestion(admin.user.id);
        const created = await adminApi.post(
            "/api/v1/quiz-exam",
            fixtures.examPayload({ questionIds: [question.id] }),
        );
        examId = created.data.data.id;
    }, 60000);

    afterAll(async () => {
        await fixtures.cleanup();
        await disconnectFixtures();
    });

    test("requires admin access", async () => {
        const checks = await Promise.all([
            publicApi.patch(`/api/v1/quiz-exam/${examId}/publish`, { published: true }).then((r) => [r, 401] as const),
            userApi.patch(`/api/v1/quiz-exam/${examId}/publish`, { published: true }).then((r) => [r, 403] as const),
        ]);
        for (const [response, status] of checks) {
            expect(response.status).toBe(status);
            expect(response.data).toMatchObject({ success: false, data: null });
        }
    });

    test("validates id, body and exam existence", async () => {
        const invalidId = await adminApi.patch("/api/v1/quiz-exam/abc/publish", {
            published: true,
        });
        expect(invalidId.status).toBe(400);
        expect(invalidId.data.message).toBe("Invalid exam id");

        const invalidBody = await adminApi.patch(`/api/v1/quiz-exam/${examId}/publish`, {
            published: "yes",
        });
        expect(invalidBody.status).toBe(400);
        expect(invalidBody.data.message).toBe("published must be a boolean");

        const missing = await adminApi.patch("/api/v1/quiz-exam/2147483647/publish", {
            published: true,
        });
        expect(missing.status).toBe(404);
        expect(missing.data.message).toBe("Quiz exam not found");
    });

    test("publishes and unpublishes results", async () => {
        const published = await adminApi.patch(`/api/v1/quiz-exam/${examId}/publish`, {
            published: true,
        });
        expect(published.status).toBe(200);
        expect(published.data).toMatchObject({
            success: true,
            message: "Results published successfully",
            data: { id: examId, resultsPublished: true },
        });

        const unpublished = await adminApi.patch(`/api/v1/quiz-exam/${examId}/publish`, {
            published: false,
        });
        expect(unpublished.status).toBe(200);
        expect(unpublished.data).toMatchObject({
            success: true,
            message: "Results unpublished",
            data: { id: examId, resultsPublished: false },
        });
    });
});
