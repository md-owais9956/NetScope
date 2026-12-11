cmake_minimum_required(VERSION 3.24)

project(netscope_engine
  VERSION 0.1.0
  DESCRIPTION "NetScope packet capture and analysis engine"
  LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)
set(CMAKE_EXPORT_COMPILE_COMMANDS ON)

list(APPEND CMAKE_MODULE_PATH "${CMAKE_CURRENT_SOURCE_DIR}/cmake")

option(NETSCOPE_BUILD_TESTS "Build engine unit tests" ON)
option(NETSCOPE_WITH_PCAP "Enable live capture via Npcap (Windows) / libpcap (Linux) when found" ON)
option(NETSCOPE_WARNINGS_AS_ERRORS "Treat compiler warnings as errors" OFF)
option(NETSCOPE_ENABLE_SANITIZERS "Enable ASan/UBSan (GCC/Clang, non-Windows)" OFF)

include(NetScopeWarnings)
include(NetScopeDependencies)

# ---------------------------------------------------------------------------
# Optional packet-capture SDK. The engine always builds without it; offline
# pcap-file mode does not depend on libpcap/Npcap.
# ---------------------------------------------------------------------------
set(NETSCOPE_PCAP_BACKEND "none")
if(NETSCOPE_WITH_PCAP)
  find_package(PCAP)
  if(PCAP_FOUND)
    if(WIN32)
      set(NETSCOPE_PCAP_BACKEND "npcap")
    else()
      set(NETSCOPE_PCAP_BACKEND "libpcap")
    endif()
  endif()
endif()
message(STATUS "NetScope: packet capture backend = ${NETSCOPE_PCAP_BACKEND}")

configure_file(
  ${CMAKE_CURRENT_SOURCE_DIR}/include/netscope/version.hpp.in
  ${CMAKE_CURRENT_BINARY_DIR}/generated/netscope/version.hpp
  @ONLY)

# ---------------------------------------------------------------------------
# Core library: everything except main(), so tests link the same code.
# ---------------------------------------------------------------------------
add_library(netscope_core STATIC
  src/core/build_info.cpp
  src/core/cli.cpp)

target_include_directories(netscope_core
  PUBLIC
    ${CMAKE_CURRENT_SOURCE_DIR}/include
    ${CMAKE_CURRENT_BINARY_DIR}/generated)

target_link_libraries(netscope_core PUBLIC netscope::json)
netscope_set_warnings(netscope_core)

target_compile_definitions(netscope_core PUBLIC
  NETSCOPE_PCAP_BACKEND="${NETSCOPE_PCAP_BACKEND}")
if(PCAP_FOUND)
  target_link_libraries(netscope_core PUBLIC PCAP::PCAP)
  target_compile_definitions(netscope_core PUBLIC NETSCOPE_HAVE_PCAP=1)
endif()

add_executable(netscope-engine src/main.cpp)
target_link_libraries(netscope-engine PRIVATE netscope_core)
netscope_set_warnings(netscope-engine)

if(NETSCOPE_BUILD_TESTS)
  enable_testing()
  add_subdirectory(tests)
endif()
