# NetScope API

Base URL: `http://127.0.0.1:8000`. All REST routes are versioned under `/api/v1`.
Interactive OpenAPI documentation is served at `/docs` and the schema at `/openapi.json`.

This file documents what is **implemented**. Planned endpoints are listed at the end.

## `GET /api/v1/health`

Health of the API, the database and the capture engine.

| HTTP | `status` | Meaning |
|---|---|---|
| 200 | `ok` | All components healthy |
| 200 | `degraded` | API and database fine. Engine binary missing or failing |
| 503 | `error` | Database unreachable |

```json
{
  "status": "ok",
  "environment": "development",
  "server_time": "2026-12-11T19:13:12.811981Z",
  "uptime_seconds": 2.078,
  "components": {
    "api": { "status": "ok", "version": "0.1.0" },
    "database": { "status": "ok", "dialect": "sqlite", "detail": null },
    "engine": {
      "status": "ok",
      "binary": "netscope-engine.exe",
      "detail": null,
      "info": {
        "name": "netscope-engine",
        "version": "0.1.0",
        "ipc_protocol_version": 1,
        "build": { "compiler": "clang 22.1.8", "platform": "windows", "architecture": "x86_64",
                   "cxx_standard": 202002, "build_type": "debug" },
        "capabilities": { "pcap_backend": "none", "live_capture": false, "offline_capture": false }
      }
    }
  }
}
```

Notes:

* Requests whose `Host` header is not in `NETSCOPE_ALLOWED_HOSTS` (default `127.0.0.1`,
  `localhost`) are rejected with HTTP 400 `Invalid host header`. This applies to the WebSocket too
  and protects against DNS rebinding.
* `capabilities.pcap_backend` is the capture SDK the engine was linked against.
  `live_capture` / `offline_capture` are `true` only once those features are implemented.
* `engine.status` is `unavailable` when no binary is found, and `error` when it fails to run,
  times out (default 5 s) or prints output that fails schema validation.
* Engine probe results are cached for `NETSCOPE_ENGINE_PROBE_CACHE_SECONDS` (default 30 s),
  so polling the health endpoint does not spawn a process per request.
* File-system paths are intentionally not returned. They appear only in the API log.

## WebSocket `/ws/live`

The single real-time channel. JSON text frames.

**Origin check:** browsers do not apply CORS to WebSockets, so the server rejects handshakes
whose `Origin` header is not in `NETSCOPE_CORS_ORIGINS` (HTTP 403 / close code 1008).
Clients without an `Origin` header, such as non-browser tools on the same machine, are accepted.

Server → client:

| `type` | Fields | When |
|---|---|---|
| `hello` | `protocol` (1), `api_version`, `server_time`, `heartbeat_seconds` | Immediately after connect |
| `heartbeat` | `server_time` | Every `NETSCOPE_WS_HEARTBEAT_SECONDS` (default 5) |
| `pong` | `server_time` | Reply to `ping` |
| `error` | `code` (`invalid_json`, `unsupported_message`, `binary_not_supported`), `message` | Bad client message; the connection stays open |

Client → server: `{"type": "ping"}`.

Frames larger than `NETSCOPE_WS_MAX_MESSAGE_BYTES` (64 KiB) are rejected.

## Planned (not implemented yet)

| Endpoint | Milestone |
|---|---|
| `GET /api/v1/interfaces` | 3 |
| `GET /api/v1/capture/status`, `POST /api/v1/capture/start`, `POST /api/v1/capture/stop` | 3 |
| `GET /api/v1/packets`, `GET /api/v1/packets/{id}` | 3–4 |
| `GET /api/v1/traffic/summary`, `GET /api/v1/traffic/history`, `GET /api/v1/protocols` | 3–4 |
| `GET /api/v1/devices`, `GET /api/v1/endpoints` | 5 |
| `GET /api/v1/alerts`, `PATCH /api/v1/alerts/{id}/acknowledge` | 6 |
| `GET /api/v1/settings`, `PUT /api/v1/settings` | 3 |
| `/ws/live` events `stats`, `packets`, `alert`, `capture_state` | 3–6 |
