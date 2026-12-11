#include "netscope/build_info.hpp"

#include <string>

#include "netscope/version.hpp"

#ifndef NETSCOPE_PCAP_BACKEND
#define NETSCOPE_PCAP_BACKEND "none"
#endif

namespace netscope {
namespace {

std::string compiler_string() {
#if defined(__clang__)
    std::string version = __clang_version__;  // may carry a trailing space
    while (!version.empty() && version.back() == ' ') {
        version.pop_back();
    }
    return "clang " + version;
#elif defined(__GNUC__)
    return "gcc " + std::to_string(__GNUC__) + "." + std::to_string(__GNUC_MINOR__) + "." +
           std::to_string(__GNUC_PATCHLEVEL__);
#elif defined(_MSC_VER)
    return "msvc " + std::to_string(_MSC_FULL_VER);
#else
    return "unknown";
#endif
}

std::string platform_string() {
#if defined(_WIN32)
    return "windows";
#elif defined(__linux__)
    return "linux";
#elif defined(__APPLE__)
    return "macos";
#else
    return "unknown";
#endif
}

std::string architecture_string() {
#if defined(__x86_64__) || defined(_M_X64)
    return "x86_64";
#elif defined(__aarch64__) || defined(_M_ARM64)
    return "arm64";
#elif defined(__i386__) || defined(_M_IX86)
    return "x86";
#else
    return "unknown";
#endif
}

long cxx_standard() {
#if defined(_MSVC_LANG)
    return static_cast<long>(_MSVC_LANG);
#else
    return static_cast<long>(__cplusplus);
#endif
}

}  // namespace

BuildInfo current_build_info() {
    BuildInfo info;
    info.name = kEngineName;
    info.version = kEngineVersion;
    info.ipc_protocol_version = kIpcProtocolVersion;
    info.compiler = compiler_string();
    info.platform = platform_string();
    info.architecture = architecture_string();
    info.cxx_standard = cxx_standard();
#if defined(NDEBUG)
    info.build_type = "release";
#else
    info.build_type = "debug";
#endif
    // Which capture SDK the binary was linked against. This says nothing about
    // whether capture is implemented; see the capability flags below.
    info.pcap_backend = NETSCOPE_PCAP_BACKEND;
    // Capability flags must describe what this binary can actually do. No
    // capture code exists yet (live capture: Milestone 2/3, pcap file reader:
    // Milestone 2), so both are false even when an SDK is linked. Set each one
    // to true only in the commit that implements and tests that capability.
    info.live_capture_supported = false;
    info.offline_capture_supported = false;
    return info;
}

nlohmann::json to_json(const BuildInfo& info) {
    return nlohmann::json{
        {"name", info.name},
        {"version", info.version},
        {"ipc_protocol_version", info.ipc_protocol_version},
        {"build",
         {{"compiler", info.compiler},
          {"platform", info.platform},
          {"architecture", info.architecture},
          {"cxx_standard", info.cxx_standard},
          {"build_type", info.build_type}}},
        {"capabilities",
         {{"pcap_backend", info.pcap_backend},
          {"live_capture", info.live_capture_supported},
          {"offline_capture", info.offline_capture_supported}}},
    };
}

}  // namespace netscope
