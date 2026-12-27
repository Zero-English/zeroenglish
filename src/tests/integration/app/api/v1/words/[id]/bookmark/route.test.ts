import type { AxiosInstance } from "axios";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import {
    IntegrationFixtures,
    disconnectFixtures,
} from "../../../../../../helpers/fixtures";
import { publicApi } from "../../../../../../helpers/http";

const fixtures = new IntegrationFixtures();
let userApi: AxiosInstance;
let wordId: number;

describe("/api/v1/words/:id/bookmark", () => {
    beforeAll(async () => {
        const admin = await fixtures.createUser("admin", "bookmark-id-admin");
        userApi = (await fixtures.createUser("user", "bookmark-id-user")).api;
        wordId = (await fixtures.createApprovedWord(admin.user.id)).id;
    }, 60000);

    afterAll(async () => {
        await fixtures.cleanup();
        await disconnectFixtures();
    });

    test("requires authentication and a valid word id", async () => {
        const unauth = await publicApi.post(`/api/v1/words/${wordId}/bookmark`);
        expect(unauth.status).toBe(401);

        const invalidPost = await userApi.post("/api/v1/words/abc/bookmark");
        expect(invalidPost.status).toBe(400);
        expect(invalidPost.data.message).toBe("Invalid word id");

        const invalidDelete = await userApi.delete("/api/v1/words/abc/bookmark");
        expect(invalidDelete.status).toBe(400);
        expect(invalidDelete.data.message).toBe("Invalid word id");
    });

    test("creates, rejects duplicates and removes a bookmark", async () => {
        const created = await userApi.post(`/api/v1/words/${wordId}/bookmark`);
        expect(created.status).toBe(200);
        expect(created.data).toMatchObject({
            success: true,
            message: "Word bookmarked successfully",
            data: { wordId },
        });

        const duplicate = await userApi.post(`/api/v1/words/${wordId}/bookmark`);
        expect(duplicate.status).toBe(409);
        expect(duplicate.data.message).toBe("Word already bookmarked");

        const removed = await userApi.delete(`/api/v1/words/${wordId}/bookmark`);
        expect(removed.status).toBe(200);
        expect(removed.data).toMatchObject({
            success: true,
            message: "Bookmark removed successfully",
        });

        const missing = await userApi.delete(`/api/v1/words/${wordId}/bookmark`);
        expect(missing.status).toBe(404);
        expect(missing.data.message).toBe("Bookmark not found");
    });
});
