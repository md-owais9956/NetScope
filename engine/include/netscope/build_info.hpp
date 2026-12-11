#pragma once

#include <string>

#include <nlohmann/json.hpp>

namespace netscope {

// Facts about how this engine binary was built. Reported by `--health` so the
// backend can tell the user, for example, that live capture is unavailable
// because the binary was built without the Npcap SDK.
struct BuildInfo {
    std::string name;
    std::string version;
    int ipc_protocol_version = 0;
    std::string compiler;
    std::string platform;
    std::string architecture;
    long cxx_standard = 0;
    std::string build_type;
    std::string pcap_backend;  // capture SDK linked at build time: "npcap", "libpcap" or "none"
    bool live_capture_supported = false;     // true only once live capture is implemented
    bool offline_capture_supported = false;  // true only once the pcap file reader is implemented
};

BuildInfo current_build_info();

nlohmann::json to_json(const BuildInfo& info);

}  // namespace netscope
