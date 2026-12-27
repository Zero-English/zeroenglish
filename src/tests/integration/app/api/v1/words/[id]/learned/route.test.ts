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

describe("/api/v1/words/:id/learned", () => {
    beforeAll(async () => {
        const admin = await fixtures.createUser("admin", "learned-id-admin");
        userApi = (await fixtures.createUser("user", "learned-id-user")).api;
        wordId = (await fixtures.createApprovedWord(admin.user.id)).id;
    }, 60000);

    afterAll(async () => {
        await fixtures.cleanup();
        await disconnectFixtures();
    });

    test("requires authentication and a valid word id", async () => {
        const unauthPost = await publicApi.post(`/api/v1/words/${wordId}/learned`);
        const unauthDelete = await publicApi.delete(`/api/v1/words/${wordId}/learned`);
        expect(unauthPost.status).toBe(401);
        expect(unauthDelete.status).toBe(401);

        const invalidPost = await userApi.post("/api/v1/words/abc/learned");
        expect(invalidPost.status).toBe(400);
        expect(invalidPost.data.message).toBe("Invalid word id");

        const invalidDelete = await userApi.delete("/api/v1/words/abc/learned");
        expect(invalidDelete.status).toBe(400);
        expect(invalidDelete.data.message).toBe("Invalid word id");
    });

    test("marks a word learned and unlearned", async () => {
        const learned = await userApi.post(`/api/v1/words/${wordId}/learned`);
        expect(learned.status).toBe(200);
        expect(learned.data).toMatchObject({
            success: true,
            message: "Word marked as learned successfully",
            data: { wordId, learningStatus: "LEARNED" },
        });

        const list = await userApi.get("/api/v1/words/learned");
        expect(list.data.data).toContain(wordId);

        const unlearned = await userApi.delete(`/api/v1/words/${wordId}/learned`);
        expect(unlearned.status).toBe(200);
        expect(unlearned.data).toMatchObject({
            success: true,
            message: "Word marked as unlearned successfully",
        });

        const emptyDelete = await userApi.delete(`/api/v1/words/${wordId}/learned`);
        expect(emptyDelete.status).toBe(200);
        expect(emptyDelete.data.data).toBeNull();
    });
});
