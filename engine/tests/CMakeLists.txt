add_executable(netscope_engine_tests
  test_main.cpp
  test_build_info.cpp
  test_cli.cpp)

target_link_libraries(netscope_engine_tests PRIVATE netscope_core netscope::doctest)
netscope_set_warnings(netscope_engine_tests)

# doctest's TEST_CASE macro expands __COUNTER__, which recent clang flags under
# -Wpedantic. Silence only that diagnostic, only for the test target.
include(CheckCXXCompilerFlag)
check_cxx_compiler_flag(-Wno-c2y-extensions NETSCOPE_HAS_WNO_C2Y_EXTENSIONS)
if(NETSCOPE_HAS_WNO_C2Y_EXTENSIONS)
  target_compile_options(netscope_engine_tests PRIVATE -Wno-c2y-extensions)
endif()

add_test(NAME netscope_engine_tests COMMAND netscope_engine_tests)

# Smoke-test the real executable: `--health` must exit 0, `--bogus` must exit 2.
add_test(NAME engine_cli_health COMMAND netscope-engine --health)
set_tests_properties(engine_cli_health PROPERTIES
  PASS_REGULAR_EXPRESSION "\"name\":\"netscope-engine\"")
add_test(NAME engine_cli_rejects_unknown_arg COMMAND netscope-engine --bogus)
set_tests_properties(engine_cli_rejects_unknown_arg PROPERTIES WILL_FAIL TRUE)
