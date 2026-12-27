import type { AxiosInstance } from "axios";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { IntegrationFixtures, disconnectFixtures } from "../../../../../helpers/fixtures";
import { publicApi } from "../../../../../helpers/http";

const fixtures = new IntegrationFixtures();
let userApi: AxiosInstance;
let wordIds: number[];

describe("/api/v1/words/bookmarks", () => {
    beforeAll(async () => {
        const admin = await fixtures.createUser("admin", "bookmarks-admin");
        userApi = (await fixtures.createUser("user", "bookmarks-user")).api;
        const words = await Promise.all([
            fixtures.createApprovedWord(admin.user.id),
            fixtures.createApprovedWord(admin.user.id),
        ]);
        wordIds = words.map((w) => w.id);
    }, 60000);

    afterAll(async () => {
        await fixtures.cleanup();
        await disconnectFixtures();
    });

    test("requires authentication", async () => {
        const [getRes, postRes] = await Promise.all([
            publicApi.get("/api/v1/words/bookmarks"),
            publicApi.post("/api/v1/words/bookmarks", { wordIds }),
        ]);
        for (const response of [getRes, postRes]) {
            expect(response.status).toBe(401);
            expect(response.data).toMatchObject({ success: false, data: null });
        }
    });

    test("validates wordIds and bookmarks words idempotently", async () => {
        const invalidBody = await userApi.post("/api/v1/words/bookmarks", "{invalid-json", {
            headers: { "Content-Type": "application/json" },
            transformRequest: [(data) => data],
        });
        expect(invalidBody.status).toBe(400);
        expect(invalidBody.data.message).toBe("Invalid request body");

        const invalidIds = await userApi.post("/api/v1/words/bookmarks", {
            wordIds: ["nope"],
        });
        expect(invalidIds.status).toBe(400);
        expect(invalidIds.data.message).toBe("Invalid word ids");

        const tooMany = await userApi.post("/api/v1/words/bookmarks", {
            wordIds: Array.from({ length: 501 }, (_, i) => i + 1),
        });
        expect(tooMany.status).toBe(400);
        expect(tooMany.data.message).toBe("Too many word ids (max 500)");

        const empty = await userApi.post("/api/v1/words/bookmarks", { wordIds: [] });
        expect(empty.status).toBe(200);
        expect(empty.data).toMatchObject({
            success: true,
            data: { count: 0, created: 0, updated: 0 },
            message: "No words to bookmark",
        });

        const created = await userApi.post("/api/v1/words/bookmarks", { wordIds });
        expect(created.status).toBe(200);
        expect(created.data).toMatchObject({
            success: true,
            message: "Words bookmarked successfully",
            data: { count: 2, created: 2, updated: 0 },
        });

        const repeated = await userApi.post("/api/v1/words/bookmarks", { wordIds });
        expect(repeated.status).toBe(200);
        expect(repeated.data.data).toMatchObject({ count: 2, created: 0, updated: 2 });

        const list = await userApi.get("/api/v1/words/bookmarks");
        expect(list.status).toBe(200);
        expect(list.data).toMatchObject({
            success: true,
            message: "Bookmarks fetched successfully",
        });
        expect(list.data.data).toEqual(expect.arrayContaining(wordIds));
    });
});
