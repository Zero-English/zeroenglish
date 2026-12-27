import type { AxiosInstance } from "axios";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { IntegrationFixtures, disconnectFixtures } from "../../../../../helpers/fixtures";
import { publicApi } from "../../../../../helpers/http";

const fixtures = new IntegrationFixtures();
let contributorApi: AxiosInstance;
let adminApi: AxiosInstance;
let userApi: AxiosInstance;
let submittedWordId: number;

describe("GET /api/v1/words/mine", () => {
    beforeAll(async () => {
        contributorApi = (await fixtures.createUser("contributor", "mine-words-contributor")).api;
        adminApi = (await fixtures.createUser("admin", "mine-words-admin")).api;
        userApi = (await fixtures.createUser("user", "mine-words-user")).api;
        const created = await contributorApi.post(
            "/api/v1/words",
            fixtures.wordPayload("mine-words-pending"),
        );
        submittedWordId = created.data.data.id;
    }, 60000);

    afterAll(async () => {
        await fixtures.cleanup();
        await disconnectFixtures();
    });

    test("requires contributor or admin role", async () => {
        const [unauth, userRes, contributorRes, adminRes] = await Promise.all([
            publicApi.get("/api/v1/words/mine"),
            userApi.get("/api/v1/words/mine"),
            contributorApi.get("/api/v1/words/mine"),
            adminApi.get("/api/v1/words/mine"),
        ]);
        expect(unauth.status).toBe(401);
        expect(userRes.status).toBe(403);
        expect(contributorRes.status).toBe(200);
        expect(adminRes.status).toBe(200);
    });

    test("lists only the authenticated user's own words with pagination", async () => {
        const response = await contributorApi.get("/api/v1/words/mine", {
            params: { page: 1, limit: 5 },
        });
        expect(response.status).toBe(200);
        expect(response.data).toMatchObject({
            success: true,
            message: "Words fetched successfully",
            pagination: { page: 1, limit: 5, total: 1, totalPages: 1 },
        });
        expect(response.data.data).toEqual(
            expect.arrayContaining([
                expect.objectContaining({ id: submittedWordId, isPending: true }),
            ]),
        );

        const adminResponse = await adminApi.get("/api/v1/words/mine");
        expect(adminResponse.status).toBe(200);
        expect(adminResponse.data.data).toEqual([]);
    });
});
