import { describe, expect, it } from "vitest";

import { parseLiveMessage, reconnectDelayMs } from "./liveSocket";

describe("parseLiveMessage", () => {
  it("accepts known message types", () => {
    expect(parseLiveMessage('{"type":"heartbeat","server_time":"t"}')).toEqual({ type: "heartbeat", server_time: "t" });
  });

  it.each([
    ["not json", "{oops"],
    ["unknown type", '{"type":"exec","cmd":"x"}'],
    ["array", "[1,2]"],
    ["null", "null"],
    ["binary frame", new ArrayBuffer(4)],
  ])("ignores %s", (_name, raw) => {
    expect(parseLiveMessage(raw)).toBeNull();
  });
});

describe("reconnectDelayMs", () => {
  it("backs off exponentially and caps at 30s", () => {
    expect(reconnectDelayMs(0)).toBe(1000);
    expect(reconnectDelayMs(3)).toBe(8000);
    expect(reconnectDelayMs(20)).toBe(30000);
  });
});
