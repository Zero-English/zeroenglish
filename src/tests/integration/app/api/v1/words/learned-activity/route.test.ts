import type { AxiosInstance } from "axios";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { IntegrationFixtures, disconnectFixtures } from "../../../../../helpers/fixtures";
import { publicApi } from "../../../../../helpers/http";

const fixtures = new IntegrationFixtures();
let userApi: AxiosInstance;
let adminApi: AxiosInstance;
let userId: number;
let wordId: number;

describe("GET /api/v1/words/learned-activity", () => {
    beforeAll(async () => {
        const admin = await fixtures.createUser("admin", "activity-admin");
        adminApi = admin.api;
        const user = await fixtures.createUser("user", "activity-user");
        userApi = user.api;
        userId = user.user.id;
        wordId = (await fixtures.createApprovedWord(admin.user.id)).id;
        const learned = await userApi.post("/api/v1/words/learned", { wordIds: [wordId] });
        expect(learned.status).toBe(200);
    }, 60000);

    afterAll(async () => {
        await fixtures.cleanup();
        await disconnectFixtures();
    });

    test("requires authentication and rejects invalid ranges", async () => {
        const unauth = await publicApi.get("/api/v1/words/learned-activity");
        expect(unauth.status).toBe(401);

        const invalid = await userApi.get("/api/v1/words/learned-activity", {
            params: { range: "2y" },
        });
        expect(invalid.status).toBe(500);
        expect(invalid.data).toMatchObject({
            success: false,
            data: null,
            message: "Invalid range",
        });
    });

    test("returns hourly and daily learned buckets and enforces admin-only userId filter", async () => {
        const hourly = await userApi.get("/api/v1/words/learned-activity", {
            params: { range: "today" },
        });
        expect(hourly.status).toBe(200);
        expect(hourly.data).toMatchObject({
            success: true,
            message: "Learned word activity fetched successfully",
        });
        expect(hourly.data.data.current).toHaveLength(24);
        expect(hourly.data.data.previous).toHaveLength(24);
        expect(
            (hourly.data.data.current as Array<{ learned: number }>).reduce(
                (sum, b) => sum + b.learned,
                0,
            ),
        ).toBeGreaterThanOrEqual(1);

        const weekly = await userApi.get("/api/v1/words/learned-activity", {
            params: { range: "7d" },
        });
        expect(weekly.status).toBe(200);
        expect(weekly.data.data.current).toHaveLength(7);

        const forbiddenFilter = await userApi.get("/api/v1/words/learned-activity", {
            params: { userId },
        });
        expect(forbiddenFilter.status).toBe(403);
        expect(forbiddenFilter.data.message).toBe("Forbidden");

        const invalidFilter = await adminApi.get("/api/v1/words/learned-activity", {
            params: { userId: "abc" },
        });
        expect(invalidFilter.status).toBe(400);
        expect(invalidFilter.data.message).toBe("Invalid user id");

        const adminFilter = await adminApi.get("/api/v1/words/learned-activity", {
            params: { userId, range: "today" },
        });
        expect(adminFilter.status).toBe(200);
        expect(adminFilter.data.success).toBe(true);
    });
});
