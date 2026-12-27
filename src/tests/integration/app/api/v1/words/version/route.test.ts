import { afterAll, describe, expect, test } from "vitest";
import { disconnectFixtures } from "../../../../../helpers/fixtures";
import { publicApi } from "../../../../../helpers/http";

afterAll(async () => {
    await disconnectFixtures();
});

describe("GET /api/v1/words/version", () => {
    test("returns the current vocabulary dataset version", async () => {
        const response = await publicApi.get("/api/v1/words/version");
        expect(response.status).toBe(200);
        expect(response.data).toMatchObject({
            success: true,
            message: "Vocabulary version fetched successfully",
            data: { version: expect.any(Number) },
        });
        expect(response.data.data.version).toBeGreaterThanOrEqual(1);
    });
});
