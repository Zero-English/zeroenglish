import type { AxiosInstance } from "axios";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { IntegrationFixtures, disconnectFixtures } from "../../../../../helpers/fixtures";
import { publicApi } from "../../../../../helpers/http";

const fixtures = new IntegrationFixtures();
let adminApi: AxiosInstance;
let userApi: AxiosInstance;
let questionId: number;

describe("/api/v1/quiz/:id", () => {
    beforeAll(async () => {
        const admin = await fixtures.createUser("admin", "quiz-id-admin");
        adminApi = admin.api;
        userApi = (await fixtures.createUser("user", "quiz-id-user")).api;
        questionId = (await fixtures.createApprovedQuestion(admin.user.id)).id;
    }, 60000);

    afterAll(async () => {
        await fixtures.cleanup();
        await disconnectFixtures();
    });

    test("guards every method with admin access", async () => {
        const checks = await Promise.all([
            publicApi.get(`/api/v1/quiz/${questionId}`).then((r) => [r, 401] as const),
            userApi.get(`/api/v1/quiz/${questionId}`).then((r) => [r, 403] as const),
            publicApi.put(`/api/v1/quiz/${questionId}`, {}).then((r) => [r, 401] as const),
            userApi.put(`/api/v1/quiz/${questionId}`, {}).then((r) => [r, 403] as const),
            publicApi.delete(`/api/v1/quiz/${questionId}`).then((r) => [r, 401] as const),
            userApi.delete(`/api/v1/quiz/${questionId}`).then((r) => [r, 403] as const),
        ]);

        for (const [response, expectedStatus] of checks) {
            expect(response.status).toBe(expectedStatus);
            expect(response.data).toMatchObject({ success: false, data: null });
        }
    });

    test("rejects invalid ids and missing questions", async () => {
        const responses = await Promise.all([
            adminApi.get("/api/v1/quiz/not-a-number"),
            adminApi.put("/api/v1/quiz/not-a-number", { answer: "x" }),
            adminApi.delete("/api/v1/quiz/not-a-number"),
            adminApi.get("/api/v1/quiz/2147483647"),
            adminApi.delete("/api/v1/quiz/2147483647"),
        ]);

        for (const response of responses.slice(0, 3)) {
            expect(response.status).toBe(400);
            expect(response.data).toMatchObject({ message: "Invalid question id" });
        }
        for (const response of responses.slice(3)) {
            expect(response.status).toBe(404);
            expect(response.data).toMatchObject({ message: "Quiz question not found" });
        }
    });

    test("fetches, updates and deletes a question", async () => {
        const fetched = await adminApi.get(`/api/v1/quiz/${questionId}`);
        expect(fetched.status).toBe(200);
        expect(fetched.data).toMatchObject({
            success: true,
            message: "Quiz question fetched successfully",
            data: { id: questionId, quizType: "ENGLISH_TO_BANGLA", isPending: false },
        });

        const updatedText = fixtures.unique("updated-question");
        const updated = await adminApi.put(`/api/v1/quiz/${questionId}`, {
            questionText: updatedText,
            difficultyLevel: "HARD",
        });
        expect(updated.status).toBe(200);
        expect(updated.data).toMatchObject({
            success: true,
            message: "Quiz question updated successfully",
            data: { id: questionId, questionText: updatedText, difficultyLevel: "HARD" },
        });

        const deleted = await adminApi.delete(`/api/v1/quiz/${questionId}`);
        expect(deleted.status).toBe(200);
        expect(deleted.data).toMatchObject({
            success: true,
            message: "Quiz question deleted successfully",
            data: null,
        });

        const afterDelete = await adminApi.get(`/api/v1/quiz/${questionId}`);
        expect(afterDelete.status).toBe(404);
    });
});
