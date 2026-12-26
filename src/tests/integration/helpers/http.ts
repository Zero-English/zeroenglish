import axios from "axios";

export const baseURL = "http://127.0.0.1:43003";

export function createApi(cookie?: string) {
    return axios.create({
        baseURL,
        timeout: 60000,
        maxRedirects: 0,
        validateStatus: () => true,
        headers: cookie ? { Cookie: cookie } : undefined,
    });
}

export const publicApi = createApi();

export function getSetCookieHeaders(headers: unknown): string[] {
    if (!headers || typeof headers !== "object") return [];
    const h = headers as Record<string, unknown>;

    const getSetCookie = (h as { getSetCookie?: () => string[] }).getSetCookie;
    if (typeof getSetCookie === "function") {
        const values = getSetCookie.call(headers);
        if (Array.isArray(values) && values.length > 0) return values;
    }

    const raw = h["set-cookie"];
    if (Array.isArray(raw))
        return raw.filter((v): v is string => typeof v === "string");
    if (typeof raw === "string") return [raw];
    return [];
}

export function cookieHeaderFromSetCookie(setCookies: string[]): string {
    return setCookies
        .map((value) => value.split(";")[0]?.trim())
        .filter((value): value is string => Boolean(value))
        .join("; ");
}

export function mergeCookies(
    ...cookies: Array<string | undefined | null>
): string {
    const map = new Map<string, string>();
    for (const cookie of cookies) {
        if (!cookie) continue;
        for (const part of cookie.split(";")) {
            const trimmed = part.trim();
            if (!trimmed) continue;
            const eq = trimmed.indexOf("=");
            if (eq <= 0) continue;
            const name = trimmed.slice(0, eq).trim();
            const value = trimmed.slice(eq + 1).trim();
            map.set(name, value);
        }
    }
    return Array.from(map.entries())
        .map(([name, value]) => `${name}=${value}`)
        .join("; ");
}
