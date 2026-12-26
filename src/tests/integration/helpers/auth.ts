import { randomUUID } from "node:crypto";
import { encode, type JWT } from "next-auth/jwt";
import { createApi, cookieHeaderFromSetCookie, getSetCookieHeaders, mergeCookies } from "./http";

export const SESSION_COOKIE_NAME = "next-auth.session-token";

export function getAuthSecret(): string {
    const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
    if (!secret) {
        throw new Error("AUTH_SECRET or NEXTAUTH_SECRET is required for auth integration tests");
    }
    return secret;
}

export async function createSessionToken(
    token: Partial<JWT> & { sub: string },
    options?: { maxAge?: number },
): Promise<string> {
    return encode({
        secret: getAuthSecret(),
        token,
        maxAge: options?.maxAge ?? 60 * 60,
    });
}

export function sessionCookieHeader(token: string, name = SESSION_COOKIE_NAME): string {
    return `${name}=${token}`;
}

export async function createAuthedApi(token: Partial<JWT> & { sub: string }) {
    const tokenValue = await createSessionToken(token);
    return createApi(sessionCookieHeader(tokenValue));
}

export async function fetchCsrf() {
    const api = createApi();
    const response = await api.get("/api/auth/csrf");
    const setCookies = getSetCookieHeaders(response.headers);
    const cookie = cookieHeaderFromSetCookie(setCookies);
    const csrfToken = (response.data as { csrfToken?: string } | undefined)?.csrfToken;
    if (response.status !== 200 || !csrfToken || !cookie) {
        throw new Error(
            `Failed to fetch CSRF token (status=${response.status}, csrfToken=${String(csrfToken)}, cookie=${cookie ? "present" : "missing"})`,
        );
    }
    return { csrfToken, cookie, setCookies, response };
}

export async function fetchCsrfForSession(sessionToken: string) {
    const sessionCookie = sessionCookieHeader(sessionToken);
    const api = createApi(sessionCookie);
    const response = await api.get("/api/auth/csrf");
    const setCookies = getSetCookieHeaders(response.headers);
    const csrfCookie = cookieHeaderFromSetCookie(setCookies);
    const csrfToken = (response.data as { csrfToken?: string } | undefined)?.csrfToken;
    const cookie = mergeCookies(sessionCookie, csrfCookie);
    if (response.status !== 200 || !csrfToken) {
        throw new Error(`Failed to fetch CSRF token for session (status=${response.status})`);
    }
    return { csrfToken, cookie, setCookies, response };
}

export function uniqueEmail(prefix: string): string {
    return `${prefix}-${randomUUID()}@example.test`;
}
