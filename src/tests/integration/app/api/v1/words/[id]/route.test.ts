import type { AxiosInstance } from "axios";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { IntegrationFixtures, disconnectFixtures } from "../../../../../helpers/fixtures";
import { publicApi } from "../../../../../helpers/http";

const fixtures = new IntegrationFixtures();
let adminApi: AxiosInstance;
let contributorApi: AxiosInstance;
let userApi: AxiosInstance;
let wordId: number;
let otherWordName: string;

describe("/api/v1/words/:id", () => {
    beforeAll(async () => {
        const admin = await fixtures.createUser("admin", "word-id-admin");
        adminApi = admin.api;
        contributorApi = (await fixtures.createUser("contributor", "word-id-contributor")).api;
        userApi = (await fixtures.createUser("user", "word-id-user")).api;
        wordId = (await fixtures.createApprovedWord(admin.user.id)).id;
        otherWordName = (await fixtures.createApprovedWord(admin.user.id)).word;
    }, 60000);

    afterAll(async () => {
        await fixtures.cleanup();
        await disconnectFixtures();
    });

    test("requires admin for PUT and DELETE", async () => {
        const checks = await Promise.all([
            publicApi.put(`/api/v1/words/${wordId}`, {}).then((r) => [r, 401] as const),
            userApi.put(`/api/v1/words/${wordId}`, {}).then((r) => [r, 403] as const),
            contributorApi.put(`/api/v1/words/${wordId}`, {}).then((r) => [r, 403] as const),
            publicApi.delete(`/api/v1/words/${wordId}`).then((r) => [r, 401] as const),
            userApi.delete(`/api/v1/words/${wordId}`).then((r) => [r, 403] as const),
            contributorApi.delete(`/api/v1/words/${wordId}`).then((r) => [r, 403] as const),
        ]);
        for (const [response, status] of checks) {
            expect(response.status).toBe(status);
            expect(response.data).toMatchObject({ success: false, data: null });
        }
    });

    test("rejects invalid ids, missing words and duplicate names on update", async () => {
        const invalidPut = await adminApi.put("/api/v1/words/abc", {});
        expect(invalidPut.status).toBe(400);
        expect(invalidPut.data.message).toBe("Invalid word id");

        const invalidDelete = await adminApi.delete("/api/v1/words/abc");
        expect(invalidDelete.status).toBe(400);
        expect(invalidDelete.data.message).toBe("Invalid word id");

        const missingPut = await adminApi.put("/api/v1/words/2147483647", {});
        expect(missingPut.status).toBe(404);
        expect(missingPut.data.message).toBe("Word not found");

        const missingDelete = await adminApi.delete("/api/v1/words/2147483647");
        expect(missingDelete.status).toBe(404);
        expect(missingDelete.data.message).toBe("Word not found");

        const duplicate = await adminApi.put(`/api/v1/words/${wordId}`, {
            word: otherWordName,
        });
        expect(duplicate.status).toBe(409);
        expect(duplicate.data.message).toBe("Word already exists");
    });

    test("updates and deletes a word", async () => {
        const payload = fixtures.wordPayload("word-id-updated");
        const updated = await adminApi.put(`/api/v1/words/${wordId}`, payload);
        expect(updated.status).toBe(200);
        expect(updated.data).toMatchObject({
            success: true,
            message: "Word updated successfully",
            data: { id: wordId, word: payload.word, definitionEn: payload.definitionEn },
        });

        const deleted = await adminApi.delete(`/api/v1/words/${wordId}`);
        expect(deleted.status).toBe(200);
        expect(deleted.data).toMatchObject({
            success: true,
            message: "Word deleted successfully",
        });

        const afterDelete = await adminApi.delete(`/api/v1/words/${wordId}`);
        expect(afterDelete.status).toBe(404);
    });
});
