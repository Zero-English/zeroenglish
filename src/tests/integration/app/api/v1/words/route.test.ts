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
let adminWordId: number;
let pendingWordId: number;

describe("/api/v1/words", () => {
    beforeAll(async () => {
        adminApi = (await fixtures.createUser("admin", "words-admin")).api;
        contributorApi = (await fixtures.createUser("contributor", "words-contributor")).api;
        userApi = (await fixtures.createUser("user", "words-user")).api;
        const adminWord = await fixtures.createApprovedWord(
            (await fixtures.createUser("admin", "words-owner")).user.id,
        );
        adminWordId = adminWord.id;
        pendingWordId = (
            await contributorApi.post("/api/v1/words", fixtures.wordPayload("words-pending"))
        ).data.data.id;
    }, 60000);

    afterAll(async () => {
        await fixtures.cleanup();
        await disconnectFixtures();
    });

    test("GET requires admin and supports pagination and bulk", async () => {
        const [unauth, userRes, contributorRes] = await Promise.all([
            publicApi.get("/api/v1/words"),
            userApi.get("/api/v1/words"),
            contributorApi.get("/api/v1/words"),
        ]);
        expect(unauth.status).toBe(401);
        expect(userRes.status).toBe(403);
        expect(contributorRes.status).toBe(403);

        const paged = await adminApi.get("/api/v1/words", {
            params: { page: 1, limit: 5 },
        });
        expect(paged.status).toBe(200);
        expect(paged.data).toMatchObject({
            success: true,
            message: "Words fetched successfully",
            pagination: { page: 1, limit: 5, total: expect.any(Number), totalPages: expect.any(Number) },
        });
        expect(paged.data.data.length).toBeLessThanOrEqual(5);

        const bulk = await adminApi.get("/api/v1/words", { params: { bulk: "true" } });
        expect(bulk.status).toBe(200);
        expect(bulk.data).toMatchObject({ success: true });
        expect(bulk.data.data).toEqual(
            expect.arrayContaining([
                expect.objectContaining({ id: adminWordId, isPending: false }),
                expect.objectContaining({ id: pendingWordId, isPending: true }),
            ]),
        );
    });

    test("POST requires contributor or admin and validates single-word creation", async () => {
        const [unauth, userRes] = await Promise.all([
            publicApi.post("/api/v1/words", fixtures.wordPayload("words-unauth")),
            userApi.post("/api/v1/words", fixtures.wordPayload("words-forbidden")),
        ]);
        expect(unauth.status).toBe(401);
        expect(userRes.status).toBe(403);

        const missing = await contributorApi.post("/api/v1/words", { word: "only-word" });
        expect(missing.status).toBe(400);
        expect(missing.data.message).toContain("Missing required fields:");

        const payload = fixtures.wordPayload("words-created");
        const created = await contributorApi.post("/api/v1/words", payload);
        expect(created.status).toBe(201);
        expect(created.data).toMatchObject({
            success: true,
            message: "Word created successfully",
            data: {
                word: payload.word,
                isPending: true,
                meaningBn: payload.meaningBn,
                level: "A1",
            },
        });

        const duplicate = await adminApi.post("/api/v1/words", payload);
        expect(duplicate.status).toBe(409);
        expect(duplicate.data.message).toBe("Word already exists");
    });

    test("POST ?bulk=true validates files and imports word arrays", async () => {
        const noFile = await adminApi.post("/api/v1/words?bulk=true", new FormData());
        expect(noFile.status).toBe(400);
        expect(noFile.data.message).toBe("A .json file must be uploaded");

        const empty = await adminApi.post("/api/v1/words?bulk=true", jsonBulkFile([]));
        expect(empty.status).toBe(400);
        expect(empty.data.message).toBe("The JSON file does not contain any words");

        const notArray = await adminApi.post("/api/v1/words?bulk=true", jsonBulkFile({ word: "x" }));
        expect(notArray.status).toBe(400);
        expect(notArray.data.message).toBe("JSON must be an array of word objects");

        const invalid = await adminApi.post("/api/v1/words?bulk=true", jsonBulkFile([{}]));
        expect(invalid.status).toBe(400);
        expect(invalid.data.message).toContain("Validation failed");

        const rows = [fixtures.wordPayload("words-bulk-1"), fixtures.wordPayload("words-bulk-2")];
        const created = await contributorApi.post("/api/v1/words?bulk=true", jsonBulkFile(rows));
        expect(created.status).toBe(201);
        expect(created.data).toMatchObject({
            success: true,
            data: { count: 2 },
            message: "2 word(s) created successfully",
        });

        // Contributors cannot overwrite existing dictionary words via bulk import.
        const duplicate = await contributorApi.post(
            "/api/v1/words?bulk=true",
            jsonBulkFile([rows[0]]),
        );
        expect(duplicate.status).toBe(400);
        expect(duplicate.data.message).toContain("already exist in the dictionary");
    });

    test("PATCH requires admin and toggles pending state in bulk", async () => {
        const [unauth, userRes, invalid] = await Promise.all([
            publicApi.patch("/api/v1/words", { ids: [pendingWordId], isPending: false }),
            userApi.patch("/api/v1/words", { ids: [pendingWordId], isPending: false }),
            adminApi.patch("/api/v1/words", { ids: [], isPending: false }),
        ]);
        expect(unauth.status).toBe(401);
        expect(userRes.status).toBe(403);
        expect(invalid.status).toBe(400);

        const approved = await adminApi.patch("/api/v1/words", {
            ids: [pendingWordId],
            isPending: false,
        });
        expect(approved.status).toBe(200);
        expect(approved.data).toMatchObject({
            success: true,
            data: { count: 1 },
            message: "1 word(s) updated successfully",
        });

        const reverted = await adminApi.patch("/api/v1/words", {
            ids: [pendingWordId],
            isPending: true,
        });
        expect(reverted.status).toBe(200);
        expect(reverted.data.data.count).toBe(1);
    });
});
