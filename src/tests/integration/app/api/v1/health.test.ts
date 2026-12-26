import axios from "axios";
import { expect, test } from "vitest";

const api = axios.create({
    baseURL: "http://127.0.0.1:43003",
    timeout: 10000,
});

test("GET /api/v1/health", async () => {
    const response = await api.get("/api/v1/health");
    const { data } = response.data;

    expect(response.status).toBe(200);
    expect(response.data).toMatchObject({
        data: {
            status: "healthy",
            timestamp: expect.any(String),
            uptime: expect.any(Number),
            version: "1.0.0",
            environment: expect.toBeOneOf([
                "test",
                "development",
                "production",
            ]),
            memory: {
                used: expect.any(Number),
                total: expect.any(Number),
                external: expect.any(Number),
                rss: expect.any(Number),
            },
        },
        message: "Server is healthy and running",
        success: true,
    });
    expect(new Date(data.timestamp).toISOString()).toBe(data.timestamp);
    expect(Number.isInteger(data.uptime)).toBe(true);
    expect(data.uptime).toBeGreaterThanOrEqual(0);
});
