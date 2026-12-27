import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { IntegrationFixtures, disconnectFixtures } from "../../../../../helpers/fixtures";
import { publicApi } from "../../../../../helpers/http";

const fixtures = new IntegrationFixtures();
let approvedId: number;
let approvedWord: string;
let pendingWord: string;

describe("GET /api/v1/words/browse", () => {
    beforeAll(async () => {
        const admin = await fixtures.createUser("admin", "browse-admin");
        const created = await fixtures.createApprovedWord(admin.user.id, {
            level: "B2",
            category: "IntegrationBrowse",
            wordType: ["verb"],
        });
        approvedId = created.id;
        approvedWord = created.word;
        pendingWord = (await fixtures.createPendingWord(admin.user.id)).word;
    }, 60000);

    afterAll(async () => {
        await fixtures.cleanup();
        await disconnectFixtures();
    });

    test("paginates public words and supports level, search, category, type and sort", async () => {
        const base = await publicApi.get("/api/v1/words/browse", {
            params: { page: 1, limit: 10 },
        });
        expect(base.status).toBe(200);
        expect(base.data).toMatchObject({
            success: true,
            message: "Words fetched successfully",
            pagination: { page: 1, limit: 10, total: expect.any(Number), totalPages: expect.any(Number) },
        });
        expect(base.data.data.length).toBeLessThanOrEqual(10);

        const filtered = await publicApi.get("/api/v1/words/browse", {
            params: {
                level: "B2",
                category: "IntegrationBrowse",
                type: "verb",
                search: approvedWord,
                sort: "az",
            },
        });
        expect(filtered.status).toBe(200);
        expect(filtered.data.data).toEqual(
            expect.arrayContaining([expect.objectContaining({ id: approvedId, word: approvedWord })]),
        );
        expect(filtered.data.pagination.total).toBe(1);

        const pendingSearch = await publicApi.get("/api/v1/words/browse", {
            params: { search: pendingWord },
        });
        expect(pendingSearch.status).toBe(200);
        expect(pendingSearch.data.data).toEqual([]);
        expect(pendingSearch.data.pagination.total).toBe(0);
    });
});
