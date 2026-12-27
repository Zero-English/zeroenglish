import type { AxiosInstance } from "axios";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { IntegrationFixtures, disconnectFixtures } from "../../../../../helpers/fixtures";
import { publicApi } from "../../../../../helpers/http";

const fixtures = new IntegrationFixtures();
let adminApi: AxiosInstance;
let userApi: AxiosInstance;
let typeId: number;
let otherTypeId: number;

describe("/api/v1/quiz-type/:id", () => {
    beforeAll(async () => {
        adminApi = (await fixtures.createUser("admin", "type-id-admin")).api;
        userApi = (await fixtures.createUser("user", "type-id-user")).api;
        typeId = (await fixtures.createQuizType()).id;
        otherTypeId = (await fixtures.createQuizType()).id;
    }, 60000);

    afterAll(async () => {
        await fixtures.cleanup();
        await disconnectFixtures();
    });

    test("requires admin access", async () => {
        const checks = await Promise.all([
            publicApi.get(`/api/v1/quiz-type/${typeId}`).then((r) => [r, 401] as const),
            userApi.get(`/api/v1/quiz-type/${typeId}`).then((r) => [r, 403] as const),
            publicApi.put(`/api/v1/quiz-type/${typeId}`, { name: "X" }).then((r) => [r, 401] as const),
            userApi.put(`/api/v1/quiz-type/${typeId}`, { name: "X" }).then((r) => [r, 403] as const),
        ]);
        for (const [response, status] of checks) {
            expect(response.status).toBe(status);
            expect(response.data).toMatchObject({ success: false, data: null });
        }
    });

    test("validates id, body, missing type and duplicate name", async () => {
        const invalid = await adminApi.get("/api/v1/quiz-type/abc");
        expect(invalid.status).toBe(400);
        expect(invalid.data.message).toBe("Invalid quiz type id");

        const missing = await adminApi.get("/api/v1/quiz-type/2147483647");
        expect(missing.status).toBe(404);
        expect(missing.data.message).toBe("Quiz type not found");

        const invalidBody = await adminApi.put(`/api/v1/quiz-type/${typeId}`, { name: "" });
        expect(invalidBody.status).toBe(400);

        const duplicate = await adminApi.put(`/api/v1/quiz-type/${typeId}`, {
            name: "ENGLISH_TO_BANGLA",
        });
        expect(duplicate.status).toBe(409);
        expect(duplicate.data.message).toBe("Quiz type already exists");
    });

    test("fetches and updates a quiz type", async () => {
        const fetched = await adminApi.get(`/api/v1/quiz-type/${typeId}`);
        expect(fetched.status).toBe(200);
        expect(fetched.data.message).toBe("Quiz type fetched successfully");

        const newName = fixtures.unique("UPDATED_TYPE");
        const updated = await adminApi.put(`/api/v1/quiz-type/${typeId}`, { name: newName });
        expect(updated.status).toBe(200);
        expect(updated.data).toMatchObject({
            success: true,
            message: "Quiz type updated successfully",
            data: { id: typeId, name: newName },
        });

        const missingUpdate = await adminApi.put("/api/v1/quiz-type/2147483647", {
            name: fixtures.unique("NO_TYPE"),
        });
        expect(missingUpdate.status).toBe(404);
        void otherTypeId;
    });
});
