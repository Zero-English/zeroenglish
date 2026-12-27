import type { AxiosInstance } from "axios";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import {
    IntegrationFixtures,
    disconnectFixtures,
} from "../../../../../../helpers/fixtures";
import { publicApi } from "../../../../../../helpers/http";

const fixtures = new IntegrationFixtures();
let contributorApi: AxiosInstance;
let otherContributorApi: AxiosInstance;
let userApi: AxiosInstance;
let pendingId: number;
let otherPendingId: number;
let approvedId: number;

describe("/api/v1/words/mine/:id", () => {
    beforeAll(async () => {
        const contributor = await fixtures.createUser("contributor", "mine-word-owner");
        contributorApi = contributor.api;
        otherContributorApi = (await fixtures.createUser("contributor", "mine-word-other")).api;
        userApi = (await fixtures.createUser("user", "mine-word-user")).api;

        pendingId = (
            await contributorApi.post(
                "/api/v1/words",
                fixtures.wordPayload("mine-word-pending"),
            )
        ).data.data.id;
        otherPendingId = (
            await otherContributorApi.post(
                "/api/v1/words",
                fixtures.wordPayload("mine-word-other-pending"),
            )
        ).data.data.id;
        approvedId = (await fixtures.createApprovedWord(contributor.user.id)).id;
    }, 60000);

    afterAll(async () => {
        await fixtures.cleanup();
        await disconnectFixtures();
    });

    test("requires contributor or admin access", async () => {
        const checks = await Promise.all([
            publicApi.put(`/api/v1/words/mine/${pendingId}`, {}).then((r) => [r, 401] as const),
            userApi.put(`/api/v1/words/mine/${pendingId}`, {}).then((r) => [r, 403] as const),
            publicApi.delete(`/api/v1/words/mine/${pendingId}`).then((r) => [r, 401] as const),
            userApi.delete(`/api/v1/words/mine/${pendingId}`).then((r) => [r, 403] as const),
        ]);
        for (const [response, status] of checks) {
            expect(response.status).toBe(status);
            expect(response.data).toMatchObject({ success: false, data: null });
        }
    });

    test("rejects invalid ids, missing words, non-owners, approved words and invalid payloads", async () => {
        const invalidId = await contributorApi.put("/api/v1/words/mine/abc", {});
        expect(invalidId.status).toBe(400);
        expect(invalidId.data.message).toBe("Invalid word id");

        const missing = await contributorApi.delete("/api/v1/words/mine/2147483647");
        expect(missing.status).toBe(404);
        expect(missing.data.message).toBe("Word not found");

        const notOwner = await contributorApi.put(`/api/v1/words/mine/${otherPendingId}`, {});
        expect(notOwner.status).toBe(403);

        const approvedEdit = await contributorApi.put(`/api/v1/words/mine/${approvedId}`, {});
        expect(approvedEdit.status).toBe(409);
        expect(approvedEdit.data.message).toContain("already approved");

        const approvedDelete = await contributorApi.delete(`/api/v1/words/mine/${approvedId}`);
        expect(approvedDelete.status).toBe(409);

        const invalidBody = await contributorApi.put(`/api/v1/words/mine/${pendingId}`, {
            ...fixtures.wordPayload("mine-word-invalid"),
            word: "",
        });
        expect(invalidBody.status).toBe(400);
        expect(invalidBody.data.message).toBe("word is required");
    });

    test("updates and deletes own pending word while keeping it pending", async () => {
        const payload = fixtures.wordPayload("mine-word-updated");
        const updated = await contributorApi.put(`/api/v1/words/mine/${pendingId}`, payload);
        expect(updated.status).toBe(200);
        expect(updated.data).toMatchObject({
            success: true,
            message: "Word updated successfully",
            data: { id: pendingId, word: payload.word, isPending: true },
        });

        const deleted = await contributorApi.delete(`/api/v1/words/mine/${pendingId}`);
        expect(deleted.status).toBe(200);
        expect(deleted.data).toMatchObject({
            success: true,
            message: "Word deleted successfully",
        });

        const afterDelete = await contributorApi.delete(`/api/v1/words/mine/${pendingId}`);
        expect(afterDelete.status).toBe(404);
    });
});
