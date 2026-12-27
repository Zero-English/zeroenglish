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
let userApi: AxiosInstance;
let questionIds: number[];
let examId: number;
let examTitle: string;

describe("/api/v1/quiz-exam", () => {
    beforeAll(async () => {
        const admin = await fixtures.createUser("admin", "exam-admin");
        adminApi = admin.api;
        userApi = (await fixtures.createUser("user", "exam-user")).api;
        const questions = await Promise.all(
            [0, 1].map(() => fixtures.createApprovedQuestion(admin.user.id)),
        );
        questionIds = questions.map((q) => q.id);
    }, 60000);

    afterAll(async () => {
        await fixtures.cleanup();
        await disconnectFixtures();
    });

    test("requires admin for GET and POST", async () => {
        const checks = await Promise.all([
            publicApi.get("/api/v1/quiz-exam").then((r) => [r, 401] as const),
            userApi.get("/api/v1/quiz-exam").then((r) => [r, 403] as const),
            publicApi.post("/api/v1/quiz-exam", {}).then((r) => [r, 401] as const),
            userApi.post("/api/v1/quiz-exam", {}).then((r) => [r, 403] as const),
        ]);
        for (const [response, status] of checks) {
            expect(response.status).toBe(status);
            expect(response.data).toMatchObject({ success: false, data: null });
        }
    });

    test("validates create payloads", async () => {
        const invalid = await adminApi.post("/api/v1/quiz-exam", {
            title: "",
        });
        expect(invalid.status).toBe(400);
        expect(invalid.data.message).toContain("Validation failed");

        const missingQuestions = await adminApi.post(
            "/api/v1/quiz-exam",
            fixtures.examPayload({ questionIds: [2147483647] }),
        );
        expect(missingQuestions.status).toBe(400);
        expect(missingQuestions.data.message).toBe("One or more selected questions do not exist");

        const badSchedule = await adminApi.post(
            "/api/v1/quiz-exam",
            fixtures.examPayload({
                questionIds,
                scheduleEnabled: true,
                scheduledOpeningTime: "2026-12-01T00:00:00.000Z",
                scheduledClosingTime: "2026-11-01T00:00:00.000Z",
            }),
        );
        expect(badSchedule.status).toBe(400);
        expect(badSchedule.data.message).toContain("Opening time must be before closing time");
    });

    test("creates, lists, filters and bulk-imports exams", async () => {
        const payload = fixtures.examPayload({
            questionIds,
            mode: "WEEKLY",
            levels: ["A1", "A2"],
        });
        examTitle = payload.title;

        const created = await adminApi.post("/api/v1/quiz-exam", payload);
        expect(created.status).toBe(201);
        expect(created.data).toMatchObject({
            success: true,
            message: "Quiz exam created successfully",
            data: {
                title: examTitle,
                mode: "WEEKLY",
                questionCount: 2,
                linkedQuestionCount: 2,
            },
        });
        examId = created.data.data.id;

        const all = await adminApi.get("/api/v1/quiz-exam");
        expect(all.status).toBe(200);
        expect(all.data.message).toBe("Quiz exams fetched successfully");
        expect(all.data.data).toEqual(
            expect.arrayContaining([
                expect.objectContaining({ id: examId, questionIds }),
            ]),
        );

        const filtered = await adminApi.get("/api/v1/quiz-exam", {
            params: { page: 1, limit: 10, mode: "WEEKLY", level: "A2", search: examTitle },
        });
        expect(filtered.status).toBe(200);
        expect(filtered.data).toMatchObject({
            success: true,
            pagination: { page: 1, limit: 10, total: expect.any(Number) },
        });
        expect(filtered.data.data).toEqual(
            expect.arrayContaining([expect.objectContaining({ id: examId })]),
        );

        const bulk = await adminApi.post(
            "/api/v1/quiz-exam?bulk=true",
            jsonBulkFile([
                fixtures.examPayload({ questionIds, mode: "PRACTICE" }),
                fixtures.examPayload({ questionIds, mode: "BIWEEKLY" }),
            ]),
        );
        expect(bulk.status).toBe(201);
        expect(bulk.data).toMatchObject({
            success: true,
            data: { count: 2 },
            message: "2 exam(s) created successfully",
        });

        const emptyBulk = await adminApi.post(
            "/api/v1/quiz-exam?bulk=true",
            jsonBulkFile([]),
        );
        expect(emptyBulk.status).toBe(400);
        expect(emptyBulk.data.message).toBe("The JSON file does not contain any items");
    });
});
