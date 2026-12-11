import type { HealthResponse } from "@/lib/api";

/** Test fixtures shaped like real API responses. Used only in tests. */
export function healthFixture(overrides: Partial<HealthResponse> = {}): HealthResponse {
  return {
    status: "ok",
    environment: "test",
    server_time: "2026-12-12T10:00:00Z",
    uptime_seconds: 42.5,
    components: {
      api: { status: "ok", version: "0.1.0" },
      database: { status: "ok", dialect: "sqlite", detail: null },
      engine: {
        status: "ok",
        binary: "netscope-engine.exe",
        detail: null,
        info: {
          name: "netscope-engine",
          version: "0.1.0",
          ipc_protocol_version: 1,
          build: {
            compiler: "clang 22.1.8",
            platform: "windows",
            architecture: "x86_64",
            cxx_standard: 202002,
            build_type: "debug",
          },
          capabilities: { pcap_backend: "none", live_capture: false, offline_capture: false },
        },
      },
    },
    ...overrides,
  };
}

export function degradedHealthFixture(): HealthResponse {
  const base = healthFixture();
  return {
    ...base,
    status: "degraded",
    components: {
      ...base.components,
      engine: {
        status: "unavailable",
        binary: null,
        detail: "Engine binary not found. Build it with scripts/build-engine.ps1 or set NETSCOPE_ENGINE_PATH.",
        info: null,
      },
    },
  };
}

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}
