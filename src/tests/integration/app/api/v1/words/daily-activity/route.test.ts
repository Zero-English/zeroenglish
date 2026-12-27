import type { AxiosInstance } from "axios";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { IntegrationFixtures, disconnectFixtures } from "../../../../../helpers/fixtures";
import { publicApi } from "../../../../../helpers/http";

const fixtures = new IntegrationFixtures();
let userApi: AxiosInstance;
let wordId: number;

describe("GET /api/v1/words/daily-activity", () => {
    beforeAll(async () => {
        const admin = await fixtures.createUser("admin", "daily-activity-admin");
        userApi = (await fixtures.createUser("user", "daily-activity-user")).api;
        wordId = (await fixtures.createApprovedWord(admin.user.id)).id;
        const learned = await userApi.post("/api/v1/words/learned", { wordIds: [wordId] });
        expect(learned.status).toBe(200);
    }, 60000);

    afterAll(async () => {
        await fixtures.cleanup();
        await disconnectFixtures();
    });

    test("requires authentication", async () => {
        const response = await publicApi.get("/api/v1/words/daily-activity");
        expect(response.status).toBe(401);
        expect(response.data).toMatchObject({ success: false, data: null });
    });

    test("returns a 365-day activity heatmap and today's learned count", async () => {
        const response = await userApi.get("/api/v1/words/daily-activity");
        expect(response.status).toBe(200);
        expect(response.data).toMatchObject({
            success: true,
            message: "Daily activity fetched successfully",
            data: {
                daily: expect.any(Array),
                todayLearned: expect.any(Number),
                streak: expect.any(Number),
            },
        });
        expect(response.data.data.daily).toHaveLength(365);
        expect(response.data.data.todayLearned).toBeGreaterThanOrEqual(1);
        expect(response.data.data.daily.at(-1).count).toBeGreaterThanOrEqual(1);
    });
});
