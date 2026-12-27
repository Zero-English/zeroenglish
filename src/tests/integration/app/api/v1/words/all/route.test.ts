import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { IntegrationFixtures, disconnectFixtures } from "../../../../../helpers/fixtures";
import { publicApi } from "../../../../../helpers/http";

const fixtures = new IntegrationFixtures();
let approvedWordId: number;
let pendingWordName: string;

describe("GET /api/v1/words/all", () => {
    beforeAll(async () => {
        const admin = await fixtures.createUser("admin", "all-words-admin");
        approvedWordId = (await fixtures.createApprovedWord(admin.user.id)).id;
        pendingWordName = (await fixtures.createPendingWord(admin.user.id)).word;
    }, 60000);

    afterAll(async () => {
        await fixtures.cleanup();
        await disconnectFixtures();
    });

    test("returns all approved words in the public shape and excludes pending words", async () => {
        const response = await publicApi.get("/api/v1/words/all");
        expect(response.status).toBe(200);
        expect(response.data).toMatchObject({
            success: true,
            message: "Words fetched successfully",
        });
        expect(response.data.data).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    id: approvedWordId,
                    examples_bn: expect.any(Array),
                }),
            ]),
        );
        const words = response.data.data as Array<{ word: string }>;
        expect(words.some((w) => w.word === pendingWordName)).toBe(false);
    });
});
