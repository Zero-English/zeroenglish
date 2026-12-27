import type { AxiosInstance } from "axios";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { IntegrationFixtures, disconnectFixtures } from "../../../../../../helpers/fixtures";
import { publicApi } from "../../../../../../helpers/http";

const fixtures = new IntegrationFixtures();
let contributorApi: AxiosInstance;
let otherContributorApi: AxiosInstance;
let userApi: AxiosInstance;
let pendingId: number;
let otherPendingId: number;
let approvedId: number;

describe("/api/v1/quiz/mine/:id", () => {
    beforeAll(async () => {
        const contributor = await fixtures.createUser("contributor", "mine-id-owner");
        contributorApi = contributor.api;
        otherContributorApi = (await fixtures.createUser("contributor", "mine-id-other")).api;
        userApi = (await fixtures.createUser("user", "mine-id-user")).api;

        pendingId = (
            await contributorApi.post("/api/v1/quiz", fixtures.questionPayload("mine-id-pending"))
        ).data.data.id;
        otherPendingId = (
            await otherContributorApi.post(
                "/api/v1/quiz",
                fixtures.questionPayload("mine-id-other-pending"),
            )
        ).data.data.id;
        approvedId = (
            await fixtures.createApprovedQuestion(contributor.user.id)
        ).id;
    }, 60000);

    afterAll(async () => {
        await fixtures.cleanup();
        await disconnectFixtures();
    });

    test("requires contributor or admin access", async () => {
        const checks = await Promise.all([
            publicApi.put(`/api/v1/quiz/mine/${pendingId}`, {}).then((r) => [r, 401] as const),
            userApi.put(`/api/v1/quiz/mine/${pendingId}`, {}).then((r) => [r, 403] as const),
            publicApi.delete(`/api/v1/quiz/mine/${pendingId}`).then((r) => [r, 401] as const),
            userApi.delete(`/api/v1/quiz/mine/${pendingId}`).then((r) => [r, 403] as const),
        ]);
        for (const [response, status] of checks) {
            expect(response.status).toBe(status);
            expect(response.data).toMatchObject({ success: false, data: null });
        }
    });

    test("rejects invalid ids, missing questions, non-owners and approved questions", async () => {
        const invalidId = await contributorApi.put("/api/v1/quiz/mine/abc", {
            questionText: "x",
        });
        expect(invalidId.status).toBe(400);
        expect(invalidId.data.message).toBe("Invalid question id");

        const missing = await contributorApi.delete("/api/v1/quiz/mine/2147483647");
        expect(missing.status).toBe(404);
        expect(missing.data.message).toBe("Quiz question not found");

        const notOwner = await contributorApi.put(`/api/v1/quiz/mine/${otherPendingId}`, {
            questionText: fixtures.unique("hijack"),
        });
        expect(notOwner.status).toBe(403);

        const approvedEdit = await contributorApi.put(`/api/v1/quiz/mine/${approvedId}`, {
            questionText: fixtures.unique("approved-edit"),
        });
        expect(approvedEdit.status).toBe(409);
        expect(approvedEdit.data.message).toContain("already approved");

        const approvedDelete = await contributorApi.delete(`/api/v1/quiz/mine/${approvedId}`);
        expect(approvedDelete.status).toBe(409);

        const invalidBody = await contributorApi.put(`/api/v1/quiz/mine/${pendingId}`, {
            ...fixtures.questionPayload("mine-invalid", "ENGLISH_TO_BANGLA", {
                questionText: "",
            }),
        });
        expect(invalidBody.status).toBe(400);
        expect(invalidBody.data.message).toBe("Question text is required");
    });

    test("updates and deletes own pending question while keeping it pending", async () => {
        const updatedText = fixtures.unique("mine-updated");
        const updated = await contributorApi.put(`/api/v1/quiz/mine/${pendingId}`, {
            ...fixtures.questionPayload("mine-updated", "ENGLISH_TO_BANGLA", {
                questionText: updatedText,
            }),
        });
        expect(updated.status).toBe(200);
        expect(updated.data).toMatchObject({
            success: true,
            data: { id: pendingId, questionText: updatedText },
        });

        const mine = await contributorApi.get("/api/v1/quiz/mine");
        expect(mine.data.data).toEqual(
            expect.arrayContaining([
                expect.objectContaining({ id: pendingId, isPending: true }),
            ]),
        );

        const deleted = await contributorApi.delete(`/api/v1/quiz/mine/${pendingId}`);
        expect(deleted.status).toBe(200);
        expect(deleted.data).toMatchObject({ success: true });

        const afterDelete = await contributorApi.delete(`/api/v1/quiz/mine/${pendingId}`);
        expect(afterDelete.status).toBe(404);
    });
});
