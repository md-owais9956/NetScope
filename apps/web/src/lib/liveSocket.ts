/** Messages the API sends on /ws/live (see apps/api/app/websocket/live.py). */
export type LiveMessage =
  | { type: "hello"; protocol: number; api_version: string; server_time: string; heartbeat_seconds: number }
  | { type: "heartbeat"; server_time: string }
  | { type: "pong"; server_time: string }
  | { type: "error"; code: string; message: string };

const KNOWN_TYPES = new Set(["hello", "heartbeat", "pong", "error"]);

/** Parses one frame. Unknown or malformed frames return null and are ignored. */
export function parseLiveMessage(raw: unknown): LiveMessage | null {
  if (typeof raw !== "string" || raw.length > 1_000_000) return null;
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof value !== "object" || value === null) return null;
  const type = (value as { type?: unknown }).type;
  if (typeof type !== "string" || !KNOWN_TYPES.has(type)) return null;
  return value as LiveMessage;
}

/** Exponential backoff with a cap: 1s, 2s, 4s, ... 30s. */
export function reconnectDelayMs(attempt: number): number {
  return Math.min(30_000, 1_000 * 2 ** Math.max(0, attempt));
}
