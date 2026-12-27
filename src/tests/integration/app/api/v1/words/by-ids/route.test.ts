import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { IntegrationFixtures, disconnectFixtures } from "../../../../../helpers/fixtures";
import { publicApi } from "../../../../../helpers/http";

const fixtures = new IntegrationFixtures();
let approvedId: number;
let pendingId: number;

describe("/api/v1/words/by-ids", () => {
    beforeAll(async () => {
        const admin = await fixtures.createUser("admin", "by-ids-admin");
        approvedId = (await fixtures.createApprovedWord(admin.user.id)).id;
        pendingId = (await fixtures.createPendingWord(admin.user.id)).id;
    }, 60000);

    afterAll(async () => {
        await fixtures.cleanup();
        await disconnectFixtures();
    });

    test("GET returns No IDs provided when ids are missing", async () => {
        const response = await publicApi.get("/api/v1/words/by-ids");
        expect(response.status).toBe(200);
        expect(response.data).toMatchObject({
            success: true,
            data: [],
            message: "No IDs provided",
        });
    });

    test("GET filters out pending words, deduplicates ids and preserves order", async () => {
        const response = await publicApi.get("/api/v1/words/by-ids", {
            params: { ids: `${pendingId},${approvedId},${approvedId},invalid,-1` },
        });
        expect(response.status).toBe(200);
        expect(response.data).toMatchObject({
            success: true,
            message: "Words fetched successfully",
        });
        expect(response.data.data.map((w: { id: number }) => w.id)).toEqual([approvedId]);
    });

    test("POST accepts an ids array and rejects invalid JSON", async () => {
        const response = await publicApi.post("/api/v1/words/by-ids", {
            ids: [pendingId, approvedId],
        });
        expect(response.status).toBe(200);
        expect(response.data.data.map((w: { id: number }) => w.id)).toEqual([approvedId]);

        const invalid = await publicApi.post("/api/v1/words/by-ids", "{invalid-json", {
            headers: { "Content-Type": "application/json" },
            transformRequest: [(data) => data],
        });
        expect(invalid.status).toBe(400);
        expect(invalid.data.message).toBe("Invalid JSON body");
    });
});
