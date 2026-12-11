# NetScope Architecture

> Status: Milestone 1 (bootstrap). Sections marked **(planned, M*n*)** describe design
> decisions that are not implemented yet. Everything else exists in the repository.

## 1. Goals and non-goals

NetScope captures real packets on an interface the operator is authorized to monitor,
parses protocol headers safely, aggregates traffic into time windows, stores bounded
history, detects explainable anomalies and presents all of it in a web dashboard.

Non-goals: payload inspection beyond protocol metadata, TLS decryption, credential
extraction, active scanning beyond an explicit, rate-limited ARP sweep of a user-selected
private subnet, and any internet-facing capture service.

## 2. Component overview

```mermaid
flowchart LR
    NIC[(Network interface)] -->|Npcap / libpcap| CAP
    PCAP[(Offline .pcap file)] --> CAP
    subgraph ENGINE[netscope-engine  C++20  minimum privilege]
        CAP[Capture source] -->|bounded ring queue| PAR[Parser]
        PAR --> AGG[Aggregator 1s windows]
    end
    AGG -->|NDJSON over stdout pipe| SUP
    SUP -->|control over stdin pipe| CAP
    subgraph API[FastAPI backend  unprivileged]
        SUP[Engine supervisor] --> BUS[Event bus]
        BUS --> WR[Batched DB writer]
        BUS --> DET[Anomaly rules]
        BUS --> WS[/ws/live]
        REST[REST /api/v1]
    end
    WR --> DB[(SQLite / PostgreSQL)]
    REST --> DB
    WS --> WEB[Next.js dashboard]
    REST --> WEB
```

| Layer | Component | Language | Responsibility |
|---|---|---|---|
| A | Capture engine (`engine/src/capture`) | C++20 | Interface enumeration, live capture (Npcap/libpcap), offline pcap reading, BPF filters, drop statistics |
| B | Parser (`engine/src/parser`) | C++20 | Bounds-checked decoding of Ethernet, ARP, IPv4/6, TCP, UDP, ICMP, DNS, HTTP request line/host, TLS ClientHello SNI |
| C | Aggregator (`engine/src/aggregator`) | C++20 | Per-second counters (bytes, packets, per protocol, per endpoint, in/out), top-N tables, sampled packet summaries |
| D | Backend API (`apps/api`) | Python / FastAPI | Session lifecycle, engine supervision, REST, WebSocket fan-out, validation |
| E | Storage (`apps/api/app/db`, `apps/api/migrations`) | SQLAlchemy + Alembic | Sessions, packet metadata (no payload), aggregates, devices, endpoints, alerts, settings, retention |
| F | Analytics & detection (`apps/api/app/services`) | Python | Rolling windows, rule-based anomaly detection, later statistical baselines |
| G | Dashboard (`apps/web`) | Next.js + TypeScript + Tailwind | Overview, live traffic, packet explorer, protocols, devices, endpoints, alerts, reports, settings |

## 3. Key decisions

### 3.1 Engine ⇄ backend IPC: child process with anonymous pipes (planned, M3)

The API spawns `netscope-engine` as a child process (`subprocess` with an argument
vector, never a shell) and talks to it over the child's **stdin/stdout pipes**:

* **stdout**: newline-delimited JSON (NDJSON) events: `hello`, `stats` (1 s aggregate),
  `packets` (bounded batch of packet *summaries*), `error`, `bye`.
* **stdin**: NDJSON control commands: `stop`, `ping`.
* **stderr**: human-readable logs, forwarded to the API log.

Why: anonymous pipes have **no listening endpoint** at all, so no other local user or
remote host can connect to the engine. That satisfies "restrict local IPC to authorized local
processes" more strongly than a localhost TCP port or a named pipe, and it works the same
way on Windows and Linux. NDJSON is easy to debug and test. A binary framing can replace it
later if benchmarks show serialization is the bottleneck.

Fallback (documented, not default): if an installation requires the engine to run as a
separately elevated process (for example, Npcap installed in *admin-only* mode), the engine
can connect *out* to the API on `127.0.0.1` and authenticate with a per-session random token
passed via an environment variable. A malicious local process cannot get that token.

### 3.2 Privilege separation

* **Windows**: Npcap installed with default options lets non-admin users capture, so
  neither the engine nor the API needs elevation. If Npcap was installed with *"Restrict
  Npcap driver's access to Administrators only"*, only the engine is elevated (fallback
  above), never the API or web server.
* **Linux**: grant capabilities to the engine binary only:
  `sudo setcap cap_net_raw,cap_net_admin=eip build/netscope-engine`. The API and web run
  as a normal user.

### 3.3 Capture abstraction (planned, M2)

```cpp
class CaptureSource {                 // engine/include/netscope/capture/
  public:
    virtual ~CaptureSource() = default;
    virtual Result<void> open(const CaptureConfig&) = 0;
    virtual NextResult next(RawPacket& out) = 0;   // timeout / packet / end / error
    virtual CaptureStats stats() const = 0;        // received / dropped (if exposed)
    virtual void break_loop() = 0;
};
```

Implementations: `PcapLiveSource` (Npcap and libpcap share the pcap API; compiled only
when the pcap SDK is found at configure time) and `PcapFileSource`, a **dependency-free**
reader for classic `.pcap` files. The file reader means offline demo mode, CI and parser
tests work even on machines without Npcap/libpcap.

### 3.4 Threading and backpressure in the engine (planned, M2–M3)

```
capture thread ──► SPSC ring (fixed capacity, preallocated slots) ──► parse+aggregate thread ──► emit thread
```

* The ring buffer has a fixed capacity. When it is full the capture thread **drops and counts**
  instead of blocking, so the kernel buffer is never stalled by downstream work.
* The aggregator emits one `stats` event per second and at most `N` packet summaries per
  second (configurable). Packets beyond that are still counted but are not serialized.
* If the API reads stdout too slowly, the emit thread drops `packets` batches first and
  never drops `stats`.
* Counters reported: captured, processed, dropped by kernel/driver, dropped by queue,
  queue high-water mark, processing rate.

### 3.5 Backend data flow (planned, M3–M6)

* The supervisor task reads engine stdout and publishes typed events to an in-process
  async event bus with bounded subscriber queues. Slow WebSocket clients lose old updates
  instead of slowing everything else down.
* A DB writer task batches inserts (default: flush every 1 s or 500 rows) and runs them
  off the event loop. Capture never waits on the database because the engine is a separate
  process and the bus is bounded.
* Retention: packet metadata kept for `NETSCOPE_RETENTION_PACKETS_HOURS` (default 24 h),
  1 s aggregates rolled up into 1 min after 24 h, 1 min kept for 30 days (all configurable).

### 3.6 Storage

SQLAlchemy 2.x ORM with Alembic migrations. SQLite in WAL mode for local use; the URL is a
single setting (`NETSCOPE_DATABASE_URL`), so PostgreSQL can be added later without code
changes beyond the driver. Migrations live in `apps/api/migrations` (next to the models
they describe) instead of a top-level `database/` folder, so Alembic autogenerate can
import the models without path hacks.

### 3.7 Frontend

Next.js App Router, client components for live views, a typed API client and a single
WebSocket hook with automatic reconnection. Charts use Recharts (planned, M4). The browser
receives only aggregated events and paginated packet pages, never the raw stream.

### 3.8 Remote dashboard mode (planned, post-M7)

An agent (engine plus a thin API in *agent* mode) on the monitored machine makes an
**outbound** TLS WebSocket connection to a central dashboard, authenticates with a
per-agent token and pushes only aggregates. The central side cannot change interfaces or
filters unless an agent-side allow-list permits it. A hosted dashboard **cannot** capture
from a user's network without a locally installed agent.

## 4. Repository layout

```
NetScope/
├── apps/
│   ├── api/            FastAPI backend (app/, migrations/, tests/)
│   └── web/            Next.js dashboard (src/app, src/components, src/lib)
├── engine/             C++20 engine (include/, src/, tests/, cmake/)
├── docs/               Architecture, API, engine, setup, security docs
├── scripts/            PowerShell and POSIX helper scripts
├── tests/              Cross-component integration tests (planned, M3+)
│   └── fixtures/pcap/  Sample captures for offline mode (planned, M2)
├── docker-compose.yml  API + web containers (the engine runs on the host)
└── .env.example
```

## 5. Technical risks

| Risk | Impact | Mitigation |
|---|---|---|
| Npcap not installed / admin-only mode on Windows | No live capture | Engine reports `pcap_backend: none` in `--health`; offline pcap mode (M2) will not depend on Npcap; elevation fallback limited to the engine |
| No C++20 compiler on dev machine (this machine had GCC 6.3) | Engine does not build | Documented MSVC path plus an admin-free Zig/clang toolchain from `scripts/bootstrap-toolchain.ps1` |
| Docker Desktop cannot capture host traffic on Windows (runs in a VM) | Containerized engine sees only VM traffic | The engine is never containerized on Windows; compose runs only API and web |
| High packet rates overwhelm Python | Lag and memory growth | Aggregation happens in C++. Bounded queues on both sides. Packet summaries are rate-limited |
| Malformed/hostile packets | Memory-safety bugs | Span-based bounds-checked reader, no pointer arithmetic on raw buffers, malformed/truncated fixtures in tests, ASan/UBSan preset (`linux-asan`); CI and fuzzing planned |
| `wpcap.dll` lives in `System32\Npcap`, outside the default DLL search path | A normally linked engine cannot start at all (STATUS_DLL_NOT_FOUND, see ENGINEERING_AUDIT P2-1) | M2 loads `wpcap.dll` explicitly (delay-load or `LoadLibraryEx` from the Npcap directory) and degrades to "live capture unavailable" |
| SQLite write contention | API stalls | WAL mode, a single batched writer, retention jobs |
| Sensitive metadata (IPs, hostnames, DNS queries) | Privacy | No payload storage, retention limits, localhost-only binding by default, documented data handling |
| Node 20 is end-of-life and newer tooling requires Node ≥20.19 | Tooling drift | Versions pinned to ranges that still support 20.18. Docs recommend Node 22 LTS |

## 6. Milestones

1. **Bootstrap** (this milestone): monorepo, CMake engine with build/health info and tests,
   FastAPI with health + WebSocket heartbeat + DB init, Next.js shell with live system status,
   docs, scripts.
2. **Packet engine**: capture abstraction, interface enumeration, pcap file reader, Ethernet /
   ARP / IPv4 / IPv6 / TCP / UDP / ICMP / DNS parsing, tests with synthetic + pcap fixtures.
3. **Backend integration**: engine supervisor, NDJSON protocol, session lifecycle, models, aggregation, REST.
4. **Monitoring dashboard**: overview, live traffic, packet explorer, protocol charts.
5. **Devices & endpoints**: passive discovery, endpoint statistics, search, reports.
6. **Anomaly detection**: rule engine, alert persistence, acknowledgement.
7. **Hardening**: benchmarks, security review, integration tests, release docs.
