import type { AxiosInstance } from "axios";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { IntegrationFixtures, disconnectFixtures } from "../../../../../helpers/fixtures";
import { publicApi } from "../../../../../helpers/http";

const fixtures = new IntegrationFixtures();
let adminApi: AxiosInstance;
let userApi: AxiosInstance;
let questionIds: number[];
let examId: number;

describe("/api/v1/quiz-exam/:id", () => {
    beforeAll(async () => {
        const admin = await fixtures.createUser("admin", "exam-id-admin");
        adminApi = admin.api;
        userApi = (await fixtures.createUser("user", "exam-id-user")).api;
        const questions = await Promise.all([
            fixtures.createApprovedQuestion(admin.user.id),
            fixtures.createApprovedQuestion(admin.user.id),
        ]);
        questionIds = questions.map((q) => q.id);
        const created = await adminApi.post(
            "/api/v1/quiz-exam",
            fixtures.examPayload({ questionIds: [questionIds[0]] }),
        );
        expect(created.status).toBe(201);
        examId = created.data.data.id;
    }, 60000);

    afterAll(async () => {
        await fixtures.cleanup();
        await disconnectFixtures();
    });

    test("requires admin for GET, PUT and DELETE", async () => {
        const checks = await Promise.all([
            publicApi.get(`/api/v1/quiz-exam/${examId}`).then((r) => [r, 401] as const),
            userApi.get(`/api/v1/quiz-exam/${examId}`).then((r) => [r, 403] as const),
            publicApi.put(`/api/v1/quiz-exam/${examId}`, {}).then((r) => [r, 401] as const),
            userApi.put(`/api/v1/quiz-exam/${examId}`, {}).then((r) => [r, 403] as const),
            publicApi.delete(`/api/v1/quiz-exam/${examId}`).then((r) => [r, 401] as const),
            userApi.delete(`/api/v1/quiz-exam/${examId}`).then((r) => [r, 403] as const),
        ]);
        for (const [response, status] of checks) {
            expect(response.status).toBe(status);
            expect(response.data).toMatchObject({ success: false, data: null });
        }
    });

    test("rejects invalid id, missing exam and invalid updates", async () => {
        const invalid = await adminApi.get("/api/v1/quiz-exam/abc");
        expect(invalid.status).toBe(400);
        expect(invalid.data.message).toBe("Invalid exam id");

        const missing = await adminApi.get("/api/v1/quiz-exam/2147483647");
        expect(missing.status).toBe(404);
        expect(missing.data.message).toBe("Quiz exam not found");

        const badQuestions = await adminApi.put(`/api/v1/quiz-exam/${examId}`, {
            questionIds: [2147483647],
        });
        expect(badQuestions.status).toBe(400);
        expect(badQuestions.data.message).toBe("One or more selected questions do not exist");

        const badSchedule = await adminApi.put(`/api/v1/quiz-exam/${examId}`, {
            scheduleEnabled: true,
            scheduledOpeningTime: "2026-12-01T00:00:00.000Z",
            scheduledClosingTime: "2026-11-01T00:00:00.000Z",
        });
        expect(badSchedule.status).toBe(400);
        expect(badSchedule.data.message).toContain("Opening time must be before closing time");
    });

    test("fetches, updates and deletes an exam", async () => {
        const fetched = await adminApi.get(`/api/v1/quiz-exam/${examId}`);
        expect(fetched.status).toBe(200);
        expect(fetched.data).toMatchObject({
            success: true,
            message: "Quiz exam fetched successfully",
            data: { id: examId, linkedQuestionCount: 1, questionCount: 1 },
        });
        expect(fetched.data.data.questions).toHaveLength(1);

        const newTitle = fixtures.unique("updated-exam");
        const updated = await adminApi.put(`/api/v1/quiz-exam/${examId}`, {
            title: newTitle,
            questionIds,
            mode: "BIWEEKLY",
        });
        expect(updated.status).toBe(200);
        expect(updated.data).toMatchObject({
            success: true,
            message: "Quiz exam updated successfully",
            data: { id: examId, title: newTitle, mode: "BIWEEKLY", linkedQuestionCount: 2 },
        });

        const deleted = await adminApi.delete(`/api/v1/quiz-exam/${examId}`);
        expect(deleted.status).toBe(200);
        expect(deleted.data).toMatchObject({
            success: true,
            message: "Quiz exam deleted successfully",
        });

        const afterDelete = await adminApi.get(`/api/v1/quiz-exam/${examId}`);
        expect(afterDelete.status).toBe(404);
    });
});
