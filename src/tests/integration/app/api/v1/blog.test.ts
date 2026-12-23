import axios from "axios";
import { expect, test } from "vitest";

const api = axios.create({
    baseURL: "http://127.0.0.1:3001",
    timeout: 10000,
});

test("Blog endpoint", () => {
    expect(true).toBe(true);
});
