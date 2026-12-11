# Packet engine

`engine/` is a C++20 program, `netscope-engine`, built with CMake. It is the only NetScope
component that touches network interfaces.

## Status

| Capability | Status |
|---|---|
| CMake project, presets (MSVC, Zig/clang, Linux, Linux+ASan), warnings, `-Werror` in the `windows-zig` preset | Done (Milestone 1) |
| Optional Npcap/libpcap detection (`FindPCAP.cmake`) → `NETSCOPE_HAVE_PCAP` | Done (Milestone 1) |
| `--health` / `--version` / `--help` CLI, JSON build + capability report | Done (Milestone 1) |
| Unit tests (doctest) + CLI smoke tests (ctest) | Done (Milestone 1) |
| Capture abstraction, interface enumeration, pcap file reader | Milestone 2 |
| Ethernet / ARP / IPv4 / IPv6 / TCP / UDP / ICMP / DNS parsers | Milestone 2 |
| HTTP request-line and TLS ClientHello SNI metadata | Milestone 3–4 |
| Ring buffer, aggregator, NDJSON event stream over stdout | Milestone 3 |

## Layout

```
engine/
├── CMakeLists.txt          project, options, targets
├── CMakePresets.json       windows-msvc | windows-zig | linux | linux-asan
├── cmake/
│   ├── FindPCAP.cmake            Npcap SDK (NPCAP_SDK_DIR) / libpcap
│   ├── NetScopeDependencies.cmake nlohmann/json 3.11.3, doctest 2.4.11 (SHA-256 pinned)
│   ├── NetScopeWarnings.cmake    warning flags, sanitizers
│   └── toolchains/zig.cmake      admin-free clang toolchain
├── include/netscope/       public headers
├── src/
│   ├── main.cpp            argv → parse_cli → run_cli, top-level exception guard
│   └── core/               build_info, cli
└── tests/                  doctest unit tests + ctest smoke tests
```

`netscope_core` is a static library containing everything except `main()`, so the tests link
exactly the code that ships.

## CMake options

| Option | Default | Effect |
|---|---|---|
| `NETSCOPE_BUILD_TESTS` | `ON` | Build `netscope_engine_tests` and register ctest tests |
| `NETSCOPE_WITH_PCAP` | `ON` | Look for Npcap/libpcap. If it is not found, the engine still builds with `pcap_backend = none` |
| `NETSCOPE_WARNINGS_AS_ERRORS` | `OFF` (`ON` in `windows-zig`) | `-Werror` / `/WX` |
| `NETSCOPE_ENABLE_SANITIZERS` | `OFF` (`ON` in `linux-asan`) | ASan + UBSan |
| `NPCAP_SDK_DIR` | env var | Npcap SDK root on Windows |

## CLI contract

```
netscope-engine --health    # one line of JSON on stdout, exit 0
netscope-engine --version   # "0.1.0", exit 0
netscope-engine --help      # usage, exit 0
netscope-engine <anything else>   # usage on stderr, exit 2
```

The backend depends on these exit codes and on the `--health` JSON shape, which is validated
in `apps/api/app/schemas/health.py`. `ipc_protocol_version` is bumped on any incompatible
change to the planned stdin/stdout NDJSON protocol.

### Capability flags

`capabilities.pcap_backend` names the capture SDK the binary was **linked** against
(`npcap`, `libpcap` or `none`). It does not mean capture works. `capabilities.live_capture`
and `capabilities.offline_capture` are `true` only when that capability is implemented and
tested. Both are `false` in Milestone 1 (ENGINEERING_AUDIT P1-1).

## Loading `wpcap.dll` on Windows (requirement for Milestone 2)

Npcap installs `wpcap.dll` and `Packet.dll` in `%SystemRoot%\System32\Npcap`, which is not on
the default DLL search path. A program that imports `wpcap.dll` the normal way does not start at
all when the DLL is not found (verified during the audit: exit `0xC0000135`,
STATUS_DLL_NOT_FOUND). That would break `--health` and offline mode on machines without Npcap,
and on machines with Npcap unless "WinPcap API-compatible mode" was selected. Milestone 2 must
therefore load `wpcap.dll` explicitly (MSVC `/DELAYLOAD` with `SetDllDirectory`, or
`LoadLibraryExW` from the Npcap directory and resolving the functions it uses) and report
`live_capture: false` with a reason when loading fails.

## Parsing safety rules (apply from Milestone 2)

* Parse from `std::span<const std::byte>` through a bounds-checked reader. Every read checks
  the remaining length first. No `reinterpret_cast` of packet memory to header structs, and no
  unaligned loads.
* Header length fields (IHL, TCP data offset, IPv6 extension lengths, DNS counts and label
  pointers) are validated against the captured length *and* sane maxima before use.
* DNS name decompression limits pointer hops and total name length so loops are impossible.
* A malformed layer stops parsing of that packet, records a `malformed` flag with the layer
  name and is counted. It never throws across the capture loop.
* No payload bytes leave the engine. Only header fields and explicitly listed metadata do
  (DNS query names and types, HTTP method and host, TLS SNI and version).
