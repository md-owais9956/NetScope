# FindPCAP
# --------
# Locates the packet-capture SDK:
#   * Windows: the Npcap SDK (https://npcap.com/#download). Point NPCAP_SDK_DIR
#     (CMake cache variable or environment variable) at the unpacked SDK folder,
#     the one that contains Include/ and Lib/.
#   * Linux/macOS: libpcap development files (e.g. `libpcap-dev`).
#
# Defines PCAP_FOUND and the imported target PCAP::PCAP.

if(WIN32)
  set(_npcap_hint "${NPCAP_SDK_DIR}")
  if(NOT _npcap_hint AND DEFINED ENV{NPCAP_SDK_DIR})
    set(_npcap_hint "$ENV{NPCAP_SDK_DIR}")
  endif()

  if(CMAKE_SIZEOF_VOID_P EQUAL 8)
    set(_npcap_libdir "Lib/x64")
  else()
    set(_npcap_libdir "Lib")
  endif()

  find_path(PCAP_INCLUDE_DIR pcap.h HINTS "${_npcap_hint}" PATH_SUFFIXES Include)
  find_library(PCAP_LIBRARY NAMES wpcap HINTS "${_npcap_hint}" PATH_SUFFIXES ${_npcap_libdir})
  find_library(PCAP_PACKET_LIBRARY NAMES Packet HINTS "${_npcap_hint}" PATH_SUFFIXES ${_npcap_libdir})

  include(FindPackageHandleStandardArgs)
  find_package_handle_standard_args(PCAP DEFAULT_MSG PCAP_LIBRARY PCAP_PACKET_LIBRARY PCAP_INCLUDE_DIR)

  if(PCAP_FOUND AND NOT TARGET PCAP::PCAP)
    add_library(PCAP::PCAP UNKNOWN IMPORTED)
    set_target_properties(PCAP::PCAP PROPERTIES
      IMPORTED_LOCATION "${PCAP_LIBRARY}"
      INTERFACE_INCLUDE_DIRECTORIES "${PCAP_INCLUDE_DIR}"
      INTERFACE_LINK_LIBRARIES "${PCAP_PACKET_LIBRARY};ws2_32")
    # Npcap installs wpcap.dll under %SystemRoot%\System32\Npcap, which is NOT
    # on the default DLL search path. A normally linked engine that calls pcap
    # functions would fail to start (STATUS_DLL_NOT_FOUND), even for --health,
    # whenever that directory isn't searched. Milestone 2 must load wpcap.dll
    # explicitly (delay-load or LoadLibraryEx from the Npcap directory) and fall
    # back to "live capture unavailable". See docs/packet-engine.md.
  endif()
else()
  find_path(PCAP_INCLUDE_DIR pcap.h PATH_SUFFIXES pcap)
  find_library(PCAP_LIBRARY NAMES pcap)

  include(FindPackageHandleStandardArgs)
  find_package_handle_standard_args(PCAP DEFAULT_MSG PCAP_LIBRARY PCAP_INCLUDE_DIR)

  if(PCAP_FOUND AND NOT TARGET PCAP::PCAP)
    add_library(PCAP::PCAP UNKNOWN IMPORTED)
    set_target_properties(PCAP::PCAP PROPERTIES
      IMPORTED_LOCATION "${PCAP_LIBRARY}"
      INTERFACE_INCLUDE_DIRECTORIES "${PCAP_INCLUDE_DIR}")
  endif()
endif()

mark_as_advanced(PCAP_INCLUDE_DIR PCAP_LIBRARY PCAP_PACKET_LIBRARY)
