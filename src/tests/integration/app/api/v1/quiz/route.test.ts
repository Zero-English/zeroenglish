import type { AxiosInstance } from "axios";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { IntegrationFixtures, disconnectFixtures, jsonBulkFile } from "../../../../helpers/fixtures";
import { publicApi } from "../../../../helpers/http";

const fixtures = new IntegrationFixtures();
let adminApi: AxiosInstance;
let contributorApi: AxiosInstance;
let userApi: AxiosInstance;

describe("/api/v1/quiz", () => {
    beforeAll(async () => {
        adminApi = (await fixtures.createUser("admin", "quiz-admin")).api;
        contributorApi = (await fixtures.createUser("contributor", "quiz-contributor")).api;
        userApi = (await fixtures.createUser("user", "quiz-user")).api;
    }, 60000);

    afterAll(async () => {
        await fixtures.cleanup();
        await disconnectFixtures();
    });

    test("enforces role guards on GET, POST and PATCH", async () => {
        const checks = await Promise.all([
            publicApi.get("/api/v1/quiz").then((r) => [r, 401] as const),
            userApi.get("/api/v1/quiz").then((r) => [r, 403] as const),
            contributorApi.get("/api/v1/quiz").then((r) => [r, 403] as const),
            publicApi.post("/api/v1/quiz", {}).then((r) => [r, 401] as const),
            userApi.post("/api/v1/quiz", {}).then((r) => [r, 403] as const),
            publicApi.patch("/api/v1/quiz", {}).then((r) => [r, 401] as const),
            userApi.patch("/api/v1/quiz", {}).then((r) => [r, 403] as const),
            contributorApi.patch("/api/v1/quiz", {}).then((r) => [r, 403] as const),
        ]);

        for (const [response, expectedStatus] of checks) {
            expect(response.status).toBe(expectedStatus);
            expect(response.data).toMatchObject({ success: false, data: null });
        }
    });

    test("creates, lists, bulk updates and deletes quiz questions as admin", async () => {
        const payload = fixtures.questionPayload("admin-q", "ENGLISH_TO_BANGLA", {
            isPending: true,
        });
        const created = await adminApi.post("/api/v1/quiz", payload);
        expect(created.status).toBe(201);
        expect(created.data).toMatchObject({
            success: true,
            message: "Quiz question created successfully",
            data: {
                questionText: payload.questionText,
                quizType: "ENGLISH_TO_BANGLA",
                options: payload.options,
                answer: payload.answer,
            },
        });
        const questionId = created.data.data.id as number;
        expect(questionId).toEqual(expect.any(Number));

        const duplicate = await adminApi.post("/api/v1/quiz", payload);
        expect(duplicate.data).toMatchObject({ success: false, data: null });
        expect(duplicate.data.message).toContain("already exists");

        const invalid = await adminApi.post("/api/v1/quiz", {
            ...payload,
            questionText: fixtures.unique("invalid-q"),
            options: ["only-one"],
        });
        expect(invalid.status).toBe(400);
        expect(invalid.data.message).toContain("Validation failed at \"options\"");

        const list = await adminApi.get("/api/v1/quiz", {
            params: { page: 1, limit: 5 },
        });
        expect(list.status).toBe(200);
        expect(list.data).toMatchObject({
            success: true,
            message: "Quiz questions fetched successfully",
            pagination: { page: 1, limit: 5, total: expect.any(Number) },
        });
        expect(list.data.data).toEqual(
            expect.arrayContaining([expect.objectContaining({ id: questionId })]),
        );

        const bulkList = await adminApi.get("/api/v1/quiz", {
            params: { bulk: "true" },
        });
        expect(bulkList.status).toBe(200);
        expect(bulkList.data.data).toEqual(
            expect.arrayContaining([expect.objectContaining({ id: questionId })]),
        );

        const bulkUpdate = await adminApi.patch("/api/v1/quiz", {
            ids: [questionId],
            isPending: false,
            difficultyLevel: "MEDIUM",
        });
        expect(bulkUpdate.status).toBe(200);
        expect(bulkUpdate.data).toMatchObject({
            success: true,
            message: "1 question(s) updated successfully",
            data: { count: 1 },
        });

        const invalidBulkUpdate = await adminApi.patch("/api/v1/quiz", { ids: [questionId] });
        expect(invalidBulkUpdate.status).toBe(400);

        await adminApi.delete(`/api/v1/quiz/${questionId}`);
    });

    test("forces contributor submissions to pending and supports bulk JSON import", async () => {
        const payload = fixtures.questionPayload("contributor-q", "SYNONYMS", {
            isPending: false,
        });
        const created = await contributorApi.post("/api/v1/quiz", payload);
        expect(created.status).toBe(201);
        expect(created.data).toMatchObject({
            success: true,
            data: { questionText: payload.questionText, quizType: "SYNONYMS" },
        });

        const adminList = await adminApi.get("/api/v1/quiz", {
            params: { page: 1, limit: 100 },
        });
        expect(adminList.data.data).toEqual(
            expect.arrayContaining([
                expect.objectContaining({ id: created.data.data.id, isPending: true }),
            ]),
        );

        const bulkRows = [
            fixtures.questionPayload("bulk-q-1", "ENGLISH_TO_BANGLA", {
                class: ["Class6"],
            }),
            fixtures.questionPayload("bulk-q-2", "ENGLISH_TO_BANGLA", {
                class: ["SSC"],
            }),
        ];
        const bulk = await adminApi.post("/api/v1/quiz?bulk=true", jsonBulkFile(bulkRows));
        expect(bulk.status).toBe(201);
        expect(bulk.data).toMatchObject({
            success: true,
            message: "2 question(s) created successfully",
            data: { count: 2 },
        });

        const invalidBulk = await adminApi.post("/api/v1/quiz?bulk=true", jsonBulkFile([]));
        expect(invalidBulk.status).toBe(400);
        expect(invalidBulk.data).toMatchObject({
            success: false,
            message: "The JSON file does not contain any items",
        });

        await adminApi.delete(`/api/v1/quiz/${created.data.data.id}`);
    });
});
