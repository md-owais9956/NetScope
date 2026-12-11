# Linux setup

Linux is a secondary platform. The commands below are for Debian/Ubuntu; package names
differ slightly on other distributions. They have **not** been verified on a Linux machine
in Milestone 1. Full verification is part of Milestone 7.

## 1. Prerequisites

```bash
sudo apt update
sudo apt install -y build-essential cmake ninja-build git python3 python3-venv libpcap-dev
# Node.js 22 LTS: https://nodejs.org/en/download (or your distribution's nodesource repo)
```

Requires GCC 11+ or Clang 14+ for C++20 and CMake 3.24+. If your distribution's CMake is
older, use `python3 -m pip install --user cmake ninja`.

## 2. Build and test the engine

```bash
cd engine
cmake --preset linux
cmake --build --preset linux
ctest --preset linux
./build/linux/netscope-engine --health      # pcap_backend should be "libpcap" (live_capture stays false until M2/M3)
```

Sanitizer build: `cmake --preset linux-asan && cmake --build --preset linux-asan && ctest --preset linux-asan`.

## 3. Capture permissions (least privilege)

Do not run NetScope as root. Grant raw-capture capabilities to the **engine binary only**:

```bash
sudo setcap cap_net_raw,cap_net_admin=eip engine/build/linux/netscope-engine
getcap engine/build/linux/netscope-engine
```

Rebuilding replaces the binary and clears the capabilities, so re-run `setcap` after every build.

## 4. API and dashboard

```bash
cd apps/api
python3 -m venv .venv
.venv/bin/pip install -r requirements-dev.txt
.venv/bin/alembic upgrade head
.venv/bin/python -m app                       # http://127.0.0.1:8000

cd ../web
npm ci
npm run dev                                   # http://127.0.0.1:3000
```

## 5. Tests

```bash
(cd engine && ctest --preset linux)
(cd apps/api && .venv/bin/ruff check . && .venv/bin/pytest)
(cd apps/web && npm run typecheck && npm test)
```

## 6. Docker

On Linux the engine *could* capture from a container started with `network_mode: host` and
`cap_add: [NET_RAW, NET_ADMIN]`. This is not provided yet. Running the engine natively with
`setcap` is simpler and grants fewer privileges.
