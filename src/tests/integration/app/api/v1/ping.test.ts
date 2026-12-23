import { expect, test } from "vitest";
import axios from "axios";

test("Ping endpoint", async () => {
    const response = await axios.get("http://localhost:3000/api/v1/ping");
    expect(response.status).toBe(200);
    expect(response.data).toEqual({
        data: { pong: true },
        message: "Server is responsive",
        success: true,
    });
});
