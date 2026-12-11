#pragma once

#include <ostream>
#include <span>
#include <string>
#include <string_view>

namespace netscope {

enum class CliCommand { Help, Version, Health };

struct CliParseResult {
    bool ok = false;
    CliCommand command = CliCommand::Help;
    std::string error;  // set when ok == false
};

// Parses argv (excluding argv[0]). Pure function: no I/O, easy to test.
CliParseResult parse_cli(std::span<const std::string_view> args);

// Executes a parsed command, writing machine-readable output to `out`.
// Returns the process exit code.
int run_cli(const CliParseResult& parsed, std::ostream& out, std::ostream& err);

// Exit codes are part of the contract with the backend supervisor.
inline constexpr int kExitOk = 0;
inline constexpr int kExitUsage = 2;

}  // namespace netscope
