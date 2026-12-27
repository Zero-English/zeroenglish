import type { AxiosInstance } from "axios";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { IntegrationFixtures, disconnectFixtures } from "../../../../../helpers/fixtures";
import { publicApi } from "../../../../../helpers/http";

const fixtures = new IntegrationFixtures();
let contributorApi: AxiosInstance;
let adminApi: AxiosInstance;
let userApi: AxiosInstance;
let submittedQuestionId: number;

describe("GET /api/v1/quiz/mine", () => {
    beforeAll(async () => {
        contributorApi = (await fixtures.createUser("contributor", "mine-contributor")).api;
        adminApi = (await fixtures.createUser("admin", "mine-admin")).api;
        userApi = (await fixtures.createUser("user", "mine-user")).api;
        const payload = fixtures.questionPayload("mine-pending");
        const created = await contributorApi.post("/api/v1/quiz", payload);
        submittedQuestionId = created.data.data.id;
    }, 60000);

    afterAll(async () => {
        await fixtures.cleanup();
        await disconnectFixtures();
    });

    test("requires contributor or admin role", async () => {
        const [publicRes, userRes, contributorRes, adminRes] = await Promise.all([
            publicApi.get("/api/v1/quiz/mine"),
            userApi.get("/api/v1/quiz/mine"),
            contributorApi.get("/api/v1/quiz/mine"),
            adminApi.get("/api/v1/quiz/mine"),
        ]);
        expect(publicRes.status).toBe(401);
        expect(userRes.status).toBe(403);
        expect(contributorRes.status).toBe(200);
        expect(adminRes.status).toBe(200);
    });

    test("lists only the authenticated user's own questions with pagination", async () => {
        const response = await contributorApi.get("/api/v1/quiz/mine", {
            params: { page: 1, limit: 5 },
        });
        expect(response.status).toBe(200);
        expect(response.data).toMatchObject({
            success: true,
            message: "Quiz questions fetched successfully",
            pagination: { page: 1, limit: 5, total: 1, totalPages: 1 },
        });
        expect(response.data.data).toEqual(
            expect.arrayContaining([
                expect.objectContaining({ id: submittedQuestionId, isPending: true }),
            ]),
        );

        const adminResponse = await adminApi.get("/api/v1/quiz/mine");
        expect(adminResponse.status).toBe(200);
        expect(adminResponse.data.data).toEqual([]);
    });
});
