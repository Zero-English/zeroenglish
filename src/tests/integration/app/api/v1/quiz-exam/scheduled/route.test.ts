import type { AxiosInstance } from "axios";
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { IntegrationFixtures, disconnectFixtures } from "../../../../../helpers/fixtures";
import { publicApi } from "../../../../../helpers/http";

const fixtures = new IntegrationFixtures();
let adminApi: AxiosInstance;
let openExamId: number;
let openTitle: string;
let closedTitle: string;
let unscheduledTitle: string;

describe("GET /api/v1/quiz-exam/scheduled", () => {
    beforeAll(async () => {
        const admin = await fixtures.createUser("admin", "scheduled-admin");
        adminApi = admin.api;
        const question = await fixtures.createApprovedQuestion(admin.user.id);
        const now = Date.now();

        openTitle = fixtures.unique("scheduled-open");
        const open = await adminApi.post(
            "/api/v1/quiz-exam",
            fixtures.examPayload({
                title: openTitle,
                questionIds: [question.id],
                scheduleEnabled: true,
                scheduledOpeningTime: new Date(now - 60_000).toISOString(),
                scheduledClosingTime: new Date(now + 3_600_000).toISOString(),
            }),
        );
        expect(open.status).toBe(201);
        openExamId = open.data.data.id;

        closedTitle = fixtures.unique("scheduled-closed");
        const closed = await adminApi.post(
            "/api/v1/quiz-exam",
            fixtures.examPayload({
                title: closedTitle,
                questionIds: [question.id],
                scheduleEnabled: true,
                scheduledOpeningTime: new Date(now - 7_200_000).toISOString(),
                scheduledClosingTime: new Date(now - 3_600_000).toISOString(),
            }),
        );
        expect(closed.status).toBe(201);

        unscheduledTitle = fixtures.unique("scheduled-off");
        const unscheduled = await adminApi.post(
            "/api/v1/quiz-exam",
            fixtures.examPayload({ title: unscheduledTitle, questionIds: [question.id] }),
        );
        expect(unscheduled.status).toBe(201);
    }, 60000);

    afterAll(async () => {
        await fixtures.cleanup();
        await disconnectFixtures();
    });

    test("returns only scheduled exams whose closing time is in the future", async () => {
        const response = await publicApi.get("/api/v1/quiz-exam/scheduled");
        expect(response.status).toBe(200);
        expect(response.data.success).toBe(true);
        expect(response.data.data).toEqual(
            expect.arrayContaining([
                expect.objectContaining({
                    id: openExamId,
                    title: openTitle,
                    scheduledOpeningTime: expect.any(String),
                    scheduledClosingTime: expect.any(String),
                }),
            ]),
        );
        const titles = response.data.data.map((e: { title: string }) => e.title);
        expect(titles).not.toContain(closedTitle);
        expect(titles).not.toContain(unscheduledTitle);
    });
});
