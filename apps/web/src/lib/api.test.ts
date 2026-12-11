import { afterEach, describe, expect, it, vi } from "vitest";

import { ApiError, fetchHealth } from "./api";
import { toWebSocketUrl } from "./config";
import { healthFixture, jsonResponse } from "@/test/fixtures";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchHealth", () => {
  it("returns a parsed health response", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(healthFixture())));
    const health = await fetchHealth(undefined, "http://api.test");
    expect(health.status).toBe("ok");
    expect(fetch).toHaveBeenCalledWith("http://api.test/api/v1/health", expect.objectContaining({ cache: "no-store" }));
  });

  it("treats 503 as a valid (error) health body", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(healthFixture({ status: "error" }), 503)));
    await expect(fetchHealth(undefined, "http://api.test")).resolves.toMatchObject({ status: "error" });
  });

  it("throws ApiError when the API is unreachable", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    await expect(fetchHealth(undefined, "http://api.test")).rejects.toBeInstanceOf(ApiError);
  });

  it("throws on unexpected status and malformed bodies", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({}, 500)));
    await expect(fetchHealth(undefined, "http://api.test")).rejects.toThrow("HTTP 500");

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ status: "ok" })));
    await expect(fetchHealth(undefined, "http://api.test")).rejects.toThrow("unexpected");
  });
});

describe("toWebSocketUrl", () => {
  it("maps http/https to ws/wss", () => {
    expect(toWebSocketUrl("http://127.0.0.1:8000", "/ws/live")).toBe("ws://127.0.0.1:8000/ws/live");
    expect(toWebSocketUrl("https://netscope.example/", "/ws/live")).toBe("wss://netscope.example/ws/live");
  });
});
