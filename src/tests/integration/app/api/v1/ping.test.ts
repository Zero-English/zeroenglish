import { expect, test } from "vitest";
import axios from "axios";

const api = axios.create({
    baseURL: "http://127.0.0.1:43003",
    timeout: 10000,
});

test("GET /api/v1/ping", async () => {
    const response = await api.get("/api/v1/ping");
    expect(response.status).toBe(200);
    expect(response.data).toEqual({
        data: { pong: true },
        message: "Server is responsive",
        success: true,
    });
});
