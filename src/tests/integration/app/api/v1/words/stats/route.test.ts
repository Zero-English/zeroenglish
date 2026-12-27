import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { IntegrationFixtures, disconnectFixtures } from "../../../../../helpers/fixtures";
import { publicApi } from "../../../../../helpers/http";

const fixtures = new IntegrationFixtures();
let approvedId: number;
let pendingId: number;

describe("GET /api/v1/words/stats", () => {
    beforeAll(async () => {
        const admin = await fixtures.createUser("admin", "stats-admin");
        approvedId = (await fixtures.createApprovedWord(admin.user.id, { level: "C1" })).id;
        pendingId = (await fixtures.createPendingWord(admin.user.id, { level: "C2" })).id;
    }, 60000);

    afterAll(async () => {
        await fixtures.cleanup();
        await disconnectFixtures();
    });

    test("returns counts and references for approved words only", async () => {
        const response = await publicApi.get("/api/v1/words/stats");
        expect(response.status).toBe(200);
        expect(response.data).toMatchObject({
            success: true,
            message: "Word stats fetched successfully",
        });
        expect(response.data.data.levels).toEqual(
            expect.arrayContaining([
                expect.objectContaining({ level: "A1", count: expect.any(Number) }),
                expect.objectContaining({ level: "C1", count: expect.any(Number) }),
            ]),
        );
        expect(response.data.data.levels).toHaveLength(6);
        expect(response.data.data.wordRefs).toEqual(
            expect.arrayContaining([
                expect.objectContaining({ id: approvedId, level: "C1" }),
            ]),
        );
        expect(
            (response.data.data.wordRefs as Array<{ id: number }>).some((w) => w.id === pendingId),
        ).toBe(false);
    });
});
