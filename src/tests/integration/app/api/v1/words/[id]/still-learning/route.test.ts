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

describe("DELETE /api/v1/words/:id/still-learning", () => {
    beforeAll(async () => {
        const admin = await fixtures.createUser("admin", "still-id-admin");
        userApi = (await fixtures.createUser("user", "still-id-user")).api;
        wordId = (await fixtures.createApprovedWord(admin.user.id)).id;
    }, 60000);

    afterAll(async () => {
        await fixtures.cleanup();
        await disconnectFixtures();
    });

    test("requires authentication and a valid word id", async () => {
        const unauth = await publicApi.delete(`/api/v1/words/${wordId}/still-learning`);
        expect(unauth.status).toBe(401);

        const invalid = await userApi.delete("/api/v1/words/abc/still-learning");
        expect(invalid.status).toBe(400);
        expect(invalid.data.message).toBe("Invalid word id");
    });

    test("returns 404 when the word is not in the list and removes it when present", async () => {
        const missing = await userApi.delete(`/api/v1/words/${wordId}/still-learning`);
        expect(missing.status).toBe(404);
        expect(missing.data.message).toBe("Word not found in still learning");

        const marked = await userApi.post("/api/v1/words/still-learning", {
            wordIds: [wordId],
        });
        expect(marked.status).toBe(200);

        const removed = await userApi.delete(`/api/v1/words/${wordId}/still-learning`);
        expect(removed.status).toBe(200);
        expect(removed.data).toMatchObject({
            success: true,
            message: "Word removed from still learning successfully",
            data: { wordId },
        });

        const list = await userApi.get("/api/v1/words/still-learning");
        expect(list.data.data).not.toContain(wordId);
    });
});
