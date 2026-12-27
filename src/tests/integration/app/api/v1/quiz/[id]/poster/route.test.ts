import { afterAll, describe, expect, test } from "vitest";
import { disconnectFixtures } from "../../../../../../helpers/fixtures";
import { publicApi } from "../../../../../../helpers/http";

afterAll(async () => {
    await disconnectFixtures();
});

describe("GET /api/v1/quiz/:id/poster", () => {
    test("rejects an invalid quiz id", async () => {
        const response = await publicApi.get("/api/v1/quiz/not-a-number/poster");
        expect(response.status).toBe(400);
        expect(response.data ?? response.body).toContain("Invalid Quiz ID");
    });

    test("returns 404 for an unknown template id", async () => {
        const response = await publicApi.get("/api/v1/quiz/1/poster", {
            params: { templateId: 2147483647 },
        });
        expect(response.status).toBe(404);
        expect(response.data ?? response.body).toContain("Template not found");
    });
});
