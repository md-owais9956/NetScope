# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## [Unreleased]

### Fixed: engineering audit (see docs/ENGINEERING_AUDIT.md)

- Engine no longer reports `live_capture: true` just because the Npcap/libpcap SDK was linked;
  capability flags are true only for implemented features (P1-1).
- PowerShell scripts no longer abort under Windows PowerShell 5.1 when their output is redirected
  and a native tool writes to stderr (P1-2).
- `/ws/live` answers binary frames with a `binary_not_supported` error instead of crashing (P2-2).
- API rejects unexpected `Host` headers (`NETSCOPE_ALLOWED_HOSTS`) to prevent DNS rebinding (P2-3).
- `npm start` works without the standalone-output warning; standalone output is enabled only for
  the Docker image (P2-4).
- Corrected documentation that overstated security controls, CI and Npcap DLL handling (P2-5).
- Tests no longer depend on `NETSCOPE_*` variables in the shell; added migration, real-engine
  contract, Host-header and binary-frame tests (P3-6, P3-8). `migrations/versions/` is tracked (P3-7).

### Added: Milestone 1 (project bootstrap)

- Monorepo layout: `engine/` (C++20), `apps/api` (FastAPI), `apps/web` (Next.js), `docs/`, `scripts/`.
- Engine: CMake project with presets for MSVC, an admin-free Zig/clang toolchain, Linux and
  Linux+ASan; optional Npcap/libpcap detection; `--health`/`--version`/`--help` CLI reporting
  build and capture capabilities as JSON; doctest unit tests and ctest smoke tests.
- API: settings via `NETSCOPE_*` environment variables, SQLAlchemy 2 database layer (SQLite WAL),
  Alembic migration setup, `GET /api/v1/health` (API, database, engine), `/ws/live` WebSocket
  with origin check, hello, heartbeat and ping/pong; pytest suite.
- Dashboard: dark-first shell with navigation, Overview page with live system status and an
  honest empty state, WebSocket connection indicator with backoff reconnects; Vitest suite.
- Docker Compose for API + dashboard (loopback-only ports).
- Documentation: architecture, API, engine, Windows/Linux setup, security.
