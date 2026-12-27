import type { AxiosInstance } from "axios";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import {
    IntegrationFixtures,
    disconnectFixtures,
    jsonBulkFile,
} from "../../../../helpers/fixtures";
import { publicApi } from "../../../../helpers/http";

const fixtures = new IntegrationFixtures();
let adminApi: AxiosInstance;
let contributorApi: AxiosInstance;
let userApi: AxiosInstance;
let createdName: string;

describe("/api/v1/quiz-type", () => {
    beforeAll(async () => {
        adminApi = (await fixtures.createUser("admin", "type-admin")).api;
        contributorApi = (await fixtures.createUser("contributor", "type-contributor")).api;
        userApi = (await fixtures.createUser("user", "type-user")).api;
    }, 60000);

    afterAll(async () => {
        await fixtures.cleanup();
        await disconnectFixtures();
    });

    test("GET requires contributor or admin", async () => {
        const [publicRes, userRes, contributorRes, adminRes] = await Promise.all([
            publicApi.get("/api/v1/quiz-type"),
            userApi.get("/api/v1/quiz-type"),
            contributorApi.get("/api/v1/quiz-type"),
            adminApi.get("/api/v1/quiz-type"),
        ]);
        expect(publicRes.status).toBe(401);
        expect(userRes.status).toBe(403);
        expect(contributorRes.status).toBe(200);
        expect(adminRes.status).toBe(200);
        expect(contributorRes.data).toMatchObject({
            success: true,
            message: "Quiz types fetched successfully",
        });
        expect(contributorRes.data.data).toEqual(
            expect.arrayContaining([expect.objectContaining({ name: "ENGLISH_TO_BANGLA" })]),
        );
    });

    test("POST requires admin, validates input and rejects duplicates", async () => {
        const [publicRes, userRes, contributorRes] = await Promise.all([
            publicApi.post("/api/v1/quiz-type", { name: "X" }),
            userApi.post("/api/v1/quiz-type", { name: "X" }),
            contributorApi.post("/api/v1/quiz-type", { name: "X" }),
        ]);
        expect(publicRes.status).toBe(401);
        expect(userRes.status).toBe(403);
        expect(contributorRes.status).toBe(403);

        const invalid = await adminApi.post("/api/v1/quiz-type", { name: "" });
        expect(invalid.status).toBe(400);
        expect(invalid.data.message).toContain("Validation failed");

        createdName = fixtures.unique("TYPE");
        const created = await adminApi.post("/api/v1/quiz-type", { name: createdName });
        expect(created.status).toBe(201);
        expect(created.data).toMatchObject({
            success: true,
            message: "Quiz type created successfully",
            data: { name: createdName, questionCount: 0, resultCount: 0 },
        });

        const duplicate = await adminApi.post("/api/v1/quiz-type", { name: createdName });
        expect(duplicate.status).toBe(409);
        expect(duplicate.data.message).toBe("Quiz type already exists");
    });

    test("bulk imports quiz types from a JSON file", async () => {
        const bulk = await adminApi.post(
            "/api/v1/quiz-type?bulk=true",
            jsonBulkFile([
                { name: fixtures.unique("BULK_TYPE") },
                { name: fixtures.unique("BULK_TYPE") },
            ]),
        );
        expect(bulk.status).toBe(201);
        expect(bulk.data).toMatchObject({
            success: true,
            data: { count: 2 },
            message: "2 quiz type(s) created successfully",
        });

        const invalid = await adminApi.post("/api/v1/quiz-type?bulk=true", jsonBulkFile([]));
        expect(invalid.status).toBe(400);
        expect(invalid.data.message).toBe("The JSON file does not contain any items");
    });
});
