# Security and privacy design

NetScope observes network traffic, so it handles sensitive metadata: who talks to whom,
DNS names, timing and volumes. This document describes the controls that are in place
and the ones that are planned. Report vulnerabilities as described in [SECURITY.md](../SECURITY.md).

## Intended use

Monitoring networks and machines **you own or are explicitly authorized to monitor**, and
education. NetScope must not be used for covert monitoring of other people.

## What NetScope will never do

* Decrypt TLS/HTTPS, or extract passwords, cookies, tokens or application payloads.
* Perform internet-wide or off-subnet scanning. The only active probe (planned, M5) is an
  explicitly started, rate-limited ARP sweep of a user-selected **private** subnet.
* Execute user-supplied shell commands. Capture filters are passed to `pcap_compile` as data,
  after validation, and never interpolated into a command line.
* Exploit or interfere with traffic. Capture is receive-only.

## Controls implemented in Milestone 1

| Area | Control |
|---|---|
| Network exposure | API binds `127.0.0.1` by default; dev server binds `127.0.0.1`; Docker ports are published on `127.0.0.1` only |
| CORS | Explicit origin list; `*` is rejected at startup; credentials disabled |
| WebSocket hijacking | `Origin` checked against the allow-list (browsers do not apply CORS to WebSockets) |
| DNS rebinding | Host header checked against `NETSCOPE_ALLOWED_HOSTS` (default `127.0.0.1`, `localhost`; wildcards rejected); other hosts get HTTP 400 |
| Input limits | WebSocket frames capped (64 KiB); unknown message types and binary frames answered with an error message |
| Process execution | Engine launched with a fixed argv, `shell=False`, timeout, schema-validated output (truncated to 64 KiB before parsing; the full output is read first, which is acceptable because the binary is trusted) |
| Information disclosure | Health endpoint omits file-system paths and DB file names; DB errors exposed only as an exception class |
| Privilege | No component requires elevation. `dev-api.ps1` warns when run elevated |
| Frontend | React escapes all rendered text; no `dangerouslySetInnerHTML`; `X-Frame-Options: DENY`, `nosniff`, `no-referrer` headers |
| Supply chain | C++ dependencies pinned by version and SHA-256; npm versions exact; Python ranges compatible (`~=`) |
| Containers | API and web run as non-root users |

## Privilege separation

Only `netscope-engine` needs capture rights:

* **Windows**: Npcap without "admin-only" mode gives non-admin capture; nothing is elevated.
* **Linux**: `setcap cap_net_raw,cap_net_admin=eip` on the engine binary only.

The engine will be a child process of the API connected by anonymous pipes (see
[architecture.md](architecture.md#31-engine--backend-ipc-child-process-with-anonymous-pipes-planned-m3)).
It does not listen on any socket, so no other local or remote process can control capture.

## Planned controls

* Capture-filter validation (length, character set, `pcap_compile` dry run) (M3).
* Rate limiting of mutating endpoints (capture start/stop) (M3).
* Data retention defaults and a "purge all captured data" control (M3/M5).
* Optional API token when the API is bound to a non-loopback address (M7).
* Remote agent mode: outbound TLS from the agent, per-agent tokens, agent-side allow-list of
  remotely permitted actions (post-M7).
* Fuzzing of the parsers with malformed packet corpora, and sanitizer runs in CI (no CI exists yet) (M2/M7).

## Data handled

| Data | Stored? | Retention (planned default) |
|---|---|---|
| Packet payloads | Never | n/a |
| Packet header metadata | Yes (M3) | 24 h |
| Per-second / per-minute aggregates | Yes (M3) | 24 h / 30 days |
| Devices (IP, MAC, hostname, first/last seen) | Yes (M5) | Until purged |
| DNS query names | In packet metadata only | 24 h |
| Alerts | Yes (M6) | 90 days |
