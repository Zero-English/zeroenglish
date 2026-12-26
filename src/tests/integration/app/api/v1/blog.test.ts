import { randomUUID } from "node:crypto";
import axios from "axios";
import { encode } from "next-auth/jwt";
import { afterAll, beforeAll, expect, test, vi } from "vitest";

vi.setConfig({
    testTimeout: 60000, // 60 seconds
});
const baseURL = "http://127.0.0.1:43003";
const publicApi = axios.create({
    baseURL,
    timeout: 60000,
    validateStatus: () => true,
});
const adminApi = axios.create({
    baseURL,
    timeout: 60000,
    validateStatus: () => true, // Let the test assertions handle status codes, don't throw on non-2xx responses
});

beforeAll(async () => {
    const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
    if (!secret) {
        throw new Error(
            "AUTH_SECRET or NEXTAUTH_SECRET is required for blog integration tests",
        );
    }

    const sessionToken = await encode({
        secret,
        token: {
            sub: "2147483647",
            role: "admin",
            name: "Integration Admin",
            email: "integration-admin@example.test",
        },
        maxAge: 60 * 60,
    });
    adminApi.defaults.headers.common.Cookie = `next-auth.session-token=${sessionToken}`;
});

afterAll(() => {
    delete adminApi.defaults.headers.common.Cookie;
});

test("requires admin access for every blog route", async () => {
    const responses = await Promise.all([
        publicApi.get("/api/v1/blog"),
        publicApi.post("/api/v1/blog", {}),
        publicApi.get("/api/v1/blog/1"),
        publicApi.put("/api/v1/blog/1", {}),
        publicApi.delete("/api/v1/blog/1"),
        publicApi.patch("/api/v1/blog/1/publish", {}),
    ]);

    for (const response of responses) {
        expect(response.status).toBe(401);
        expect(response.data).toMatchObject({
            data: null,
            message: "Unauthorized",
            success: false,
        });
    }
});

test("supports creating, listing, updating, publishing, and deleting blogs", async () => {
    const uniqueId = randomUUID();
    const slug = `integration-blog-${uniqueId}`;
    const createResponse = await adminApi.post("/api/v1/blog", {
        titleEn: `Integration Blog ${uniqueId}`,
        titleBn: `ইন্টিগ্রেশন ব্লগ ${uniqueId}`,
        descriptionEn: "Blog created by the integration test.",
        descriptionBn: "ইন্টিগ্রেশন পরীক্ষার ব্লগ।",
        slug,
        keywords: ["integration", "blog"],
        contentEn: "Initial content",
        contentBn: "প্রাথমিক বিষয়বস্তু",
    });

    expect(createResponse.status).toBe(201);
    expect(createResponse.data).toMatchObject({
        message: "Blog created successfully",
        success: true,
        data: {
            titleEn: `Integration Blog ${uniqueId}`,
            slug,
            keywords: ["integration", "blog"],
            published: false,
        },
    });

    const blogId = createResponse.data.data.id as number;
    expect(blogId).toEqual(expect.any(Number));

    const listResponse = await adminApi.get("/api/v1/blog", {
        params: { page: 1, limit: 5, search: slug, published: "false" },
    });
    expect(listResponse.status).toBe(200);
    expect(listResponse.data).toMatchObject({
        message: "Blogs fetched successfully",
        success: true,
        pagination: { page: 1, limit: 5 },
        data: [expect.objectContaining({ id: blogId, slug, published: false })],
    });

    const getResponse = await adminApi.get(`/api/v1/blog/${blogId}`);
    expect(getResponse.status).toBe(200);
    expect(getResponse.data).toMatchObject({
        message: "Blog fetched successfully",
        success: true,
        data: { id: blogId, slug },
    });

    const updateResponse = await adminApi.put(`/api/v1/blog/${blogId}`, {
        titleEn: `Updated Integration Blog ${uniqueId}`,
        contentEn: "Updated content",
    });
    expect(updateResponse.status).toBe(200);
    expect(updateResponse.data).toMatchObject({
        message: "Blog updated successfully",
        success: true,
        data: {
            id: blogId,
            titleEn: `Updated Integration Blog ${uniqueId}`,
            contentEn: "Updated content",
        },
    });

    const publishResponse = await adminApi.patch(
        `/api/v1/blog/${blogId}/publish`,
        {
            published: true,
        },
    );
    expect(publishResponse.status).toBe(200);
    expect(publishResponse.data).toMatchObject({
        message: "Blog published successfully",
        success: true,
        data: { id: blogId, slug, published: true },
    });

    const publishedListResponse = await adminApi.get("/api/v1/blog", {
        params: { search: slug, published: "true" },
    });
    expect(publishedListResponse.status).toBe(200);
    expect(publishedListResponse.data.data).toEqual([
        expect.objectContaining({ id: blogId, published: true }),
    ]);

    const deleteResponse = await adminApi.delete(`/api/v1/blog/${blogId}`);
    expect(deleteResponse.status).toBe(200);
    expect(deleteResponse.data).toMatchObject({
        message: "Blog deleted successfully",
        success: true,
        data: null,
    });

    const deletedBlogResponse = await adminApi.get(`/api/v1/blog/${blogId}`);
    expect(deletedBlogResponse.status).toBe(404);
    expect(deletedBlogResponse.data).toMatchObject({
        message: "Blog not found",
        success: false,
    });
});
