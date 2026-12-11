import { API_URL } from "./config";

/** Mirrors apps/api/app/schemas/health.py. */
export interface EngineInfo {
  name: "netscope-engine";
  version: string;
  ipc_protocol_version: number;
  build: {
    compiler: string;
    platform: string;
    architecture: string;
    cxx_standard: number;
    build_type: string;
  };
  capabilities: {
    /** Capture SDK linked at build time. Does not imply that capture is implemented. */
    pcap_backend: "npcap" | "libpcap" | "none";
    live_capture: boolean;
    offline_capture: boolean;
  };
}

export interface HealthResponse {
  status: "ok" | "degraded" | "error";
  environment: string;
  server_time: string;
  uptime_seconds: number;
  components: {
    api: { status: "ok"; version: string };
    database: { status: "ok" | "error"; dialect: string; detail: string | null };
    engine: {
      status: "ok" | "unavailable" | "error";
      binary: string | null;
      detail: string | null;
      info: EngineInfo | null;
    };
  };
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number | null,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

function isHealthResponse(value: unknown): value is HealthResponse {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  const components = v.components as Record<string, unknown> | undefined;
  return (
    typeof v.status === "string" &&
    typeof components === "object" &&
    components !== null &&
    typeof components.api === "object" &&
    typeof components.database === "object" &&
    typeof components.engine === "object"
  );
}

/**
 * GET /api/v1/health. A 503 still carries a valid health body (database down),
 * so it is returned rather than thrown.
 */
export async function fetchHealth(signal?: AbortSignal, baseUrl: string = API_URL): Promise<HealthResponse> {
  let response: Response;
  try {
    response = await fetch(`${baseUrl}/api/v1/health`, { signal, cache: "no-store" });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    throw new ApiError(`Cannot reach the NetScope API at ${baseUrl}. Is it running?`, null);
  }

  if (!response.ok && response.status !== 503) {
    throw new ApiError(`API returned HTTP ${response.status}`, response.status);
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new ApiError("API returned a response that is not JSON", response.status);
  }
  if (!isHealthResponse(body)) {
    throw new ApiError("API returned an unexpected health response", response.status);
  }
  return body;
}
