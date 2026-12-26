import { afterAll, expect, test } from "vitest";
import { createApi, getSetCookieHeaders, publicApi } from "../../../../helpers/http";
import { createSessionToken, sessionCookieHeader, uniqueEmail } from "../../../../helpers/auth";
import { createTestUser, deleteTestUsers, disconnectTestPrisma } from "../../../../helpers/db";

const AUTH_COOKIE_NAMES = [
    "next-auth.session-token",
    "next-auth.csrf-token",
    "next-auth.callback-url",
    "__Secure-next-auth.session-token",
    "__Secure-next-auth.csrf-token",
    "__Secure-next-auth.callback-url",
    "__Host-next-auth.csrf-token",
] as const;

const createdUserIds: number[] = [];

afterAll(async () => {
    await deleteTestUsers(createdUserIds);
    await disconnectTestPrisma();
});

function expectClearedAuthCookies(setCookies: string[]) {
    expect(setCookies.length).toBeGreaterThan(0);

    const found = new Set<string>();
    for (const cookie of setCookies) {
        const [nameValue, ...attrs] = cookie.split(";");
        const eq = nameValue.indexOf("=");
        const name = nameValue.slice(0, eq).trim();
        const value = nameValue.slice(eq + 1).trim();
        const attrText = attrs.join(";").toLowerCase();

        if (!AUTH_COOKIE_NAMES.includes(name as (typeof AUTH_COOKIE_NAMES)[number])) continue;
        found.add(name);

        expect(value).toBe("");
        expect(attrText).toContain("path=/");
        expect(attrText).toContain("httponly");
        expect(attrText).toContain("samesite=lax");
        expect(attrText).toMatch(/max-age=0|expires=/);
    }

    for (const name of AUTH_COOKIE_NAMES) {
        expect(found.has(name)).toBe(true);
    }
}

test("POST /api/v1/auth/logout logs out unauthenticated requests", async () => {
    const response = await publicApi.post("/api/v1/auth/logout");

    expect(response.status).toBe(200);
    expect(response.data).toEqual({
        success: true,
        message: "Logged out successfully",
        data: { loggedOut: true },
    });
    expectClearedAuthCookies(getSetCookieHeaders(response.headers));
});

test("POST /api/v1/auth/logout logs out authenticated requests and is idempotent", async () => {
    const user = await createTestUser({
        name: "Logout Test User",
        email: uniqueEmail("logout-user"),
        role: "user",
    });
    createdUserIds.push(user.id);

    const token = await createSessionToken({
        sub: String(user.id),
        role: "user",
        name: user.name,
        email: user.email,
    });
    const api = createApi(sessionCookieHeader(token));

    const first = await api.post("/api/v1/auth/logout");
    const second = await api.post("/api/v1/auth/logout");

    for (const response of [first, second]) {
        expect(response.status).toBe(200);
        expect(response.data).toEqual({
            success: true,
            message: "Logged out successfully",
            data: { loggedOut: true },
        });
        expectClearedAuthCookies(getSetCookieHeaders(response.headers));
        expect(JSON.stringify(response.data)).not.toContain(token);
    }
});

test("GET /api/v1/auth/logout is not supported", async () => {
    const response = await publicApi.get("/api/v1/auth/logout");

    expect(response.status).toBe(405);
});
