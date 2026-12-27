import { afterAll, describe, expect, test } from "vitest";
import { disconnectFixtures } from "../../../../helpers/fixtures";
import { publicApi } from "../../../../helpers/http";

afterAll(async () => {
    await disconnectFixtures();
});

describe("GET /api/v1/quiz-meta", () => {
    test("returns public quiz types, classes and class counts", async () => {
        const response = await publicApi.get("/api/v1/quiz-meta");
        expect(response.status).toBe(200);
        expect(response.data).toMatchObject({
            success: true,
            message: "Quiz metadata fetched successfully",
            data: {
                quizTypes: expect.arrayContaining([
                    expect.objectContaining({ name: "ENGLISH_TO_BANGLA" }),
                ]),
                classes: expect.arrayContaining(["Class6"]),
                classCounts: expect.any(Object),
            },
        });
    });
});
