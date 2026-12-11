# NetScope
---

**Understand Your Network. See Every Connection.**



NetScope is an open-source network intelligence and monitoring platform: a C++20 packet
engine, a FastAPI backend and a Next.js dashboard. It is meant for capturing and analyzing
traffic on networks you are authorized to monitor.

> **Project status: Milestone 1 of 7 (bootstrap).** The three components build, start, talk to
> each other and are tested. **Packet capture and analysis are not implemented yet.** The
> feature table below shows what works today and what is planned. NetScope never shows
> simulated numbers as real traffic.

## Features

| Feature | Status |
|---|---|
| C++20 engine with build/capability health report, Npcap/libpcap detection | Available |
| API health endpoint covering API, database and engine | Available |
| Live WebSocket channel (hello / heartbeat / ping) with origin check | Available |
| Dashboard shell, Overview with real system status and empty state | Available |
| Offline `.pcap` analysis, protocol parsers (Ethernet, ARP, IPv4/6, TCP, UDP, ICMP, DNS) | Planned: Milestone 2 |
| Interface selection, live capture sessions, BPF filters, aggregation, REST data endpoints | Planned: Milestone 3 |
| Live traffic, packet explorer, protocol analytics | Planned: Milestone 4 |
| Passive device discovery, endpoint analytics, historical reports | Planned: Milestone 5 |
| Explainable rule-based anomaly detection and alert management | Planned: Milestone 6 |
| Benchmarks, security review, release hardening | Planned: Milestone 7 |

## Architecture

```mermaid
flowchart LR
    NIC[(Interface / .pcap)] --> E[netscope-engine<br/>C++20 · capture · parse · aggregate]
    E -- NDJSON over stdout pipe --> A[FastAPI backend<br/>sessions · storage · detection]
    A -- control over stdin pipe --> E
    A --> DB[(SQLite → PostgreSQL)]
    A -- REST /api/v1 --> W[Next.js dashboard]
    A -- WebSocket /ws/live --> W
```

* The engine is the only component that needs capture rights, and it never listens on a socket.
* The API aggregates and fans out events. The browser never receives the raw packet stream.

Details: [docs/architecture.md](docs/architecture.md).

## Technology

| Layer | Stack |
|---|---|
| Engine | C++20, CMake ≥ 3.24, Npcap (Windows) / libpcap (Linux), nlohmann/json, doctest |
| Backend | Python 3.11+, FastAPI, Pydantic v2, SQLAlchemy 2, Alembic, Uvicorn |
| Frontend | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Vitest |
| Storage | SQLite (WAL) by default; PostgreSQL-ready via `NETSCOPE_DATABASE_URL` |

## Quick start (Windows, PowerShell)

```powershell
.\scripts\bootstrap-toolchain.ps1   # admin-free CMake + Ninja + clang (skip if you use MSVC)
.\scripts\build-engine.ps1          # build + test the engine
.\scripts\setup.ps1                 # API venv, migrations, npm ci

.\scripts\dev-api.ps1               # terminal 1 → http://127.0.0.1:8000/docs
.\scripts\dev-web.ps1               # terminal 2 → http://127.0.0.1:3000
```

Full instructions, including Npcap and troubleshooting: [docs/windows-setup.md](docs/windows-setup.md).
Linux: [docs/linux-setup.md](docs/linux-setup.md).

## Screenshots

Screenshots will be added once the monitoring views exist (Milestone 4).

## Usage

At this milestone the dashboard shows whether each component is healthy and which capture
capabilities the engine was built with, for example `pcap_backend: none` when the Npcap SDK was
not available at build time. The connection indicator in the header shows the state of the live
WebSocket channel.

## API

* `GET /api/v1/health`
* `WS /ws/live`

Reference: [docs/api.md](docs/api.md). Interactive docs: `http://127.0.0.1:8000/docs`.

## Testing

```powershell
.\scripts\test-all.ps1
```

Runs the engine build and ctest (warnings as errors), ruff and pytest for the API, and tsc and
Vitest for the dashboard.

## Security and privacy

NetScope does not decrypt TLS, store payloads, extract credentials or scan beyond an
explicitly chosen private subnet. Everything binds to `127.0.0.1` by default and no component
needs administrator rights. See [docs/security.md](docs/security.md) and [SECURITY.md](SECURITY.md).

## Limitations

* Capture, parsing and analytics are not implemented yet (see Features).
* On Windows, Docker cannot capture host traffic, so the engine always runs natively.
* Passive discovery (planned) cannot guarantee that every device on a network is found.
* Linux instructions have not yet been verified on a Linux machine.
* No performance claims are made until the benchmarks planned for Milestone 7 exist.

## Roadmap

See [docs/architecture.md § Milestones](docs/architecture.md#6-milestones) and the
[CHANGELOG](CHANGELOG.md).


## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## Author

NetScope is designed and developed by **MOHD OWAIS**.


## License

[MIT](LICENSE)
