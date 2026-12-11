#include "netscope/cli.hpp"

#include "netscope/build_info.hpp"
#include "netscope/version.hpp"

namespace netscope {
namespace {

constexpr std::string_view kUsage =
    "Usage: netscope-engine <command>\n"
    "\n"
    "Commands:\n"
    "  --health    Print build and capability information as JSON\n"
    "  --version   Print the engine version\n"
    "  --help      Show this help\n"
    "\n"
    "The engine is normally started by the NetScope API, not by hand.\n";

}  // namespace

CliParseResult parse_cli(std::span<const std::string_view> args) {
    if (args.empty()) {
        return {.ok = false, .command = CliCommand::Help, .error = "no command given"};
    }
    if (args.size() > 1) {
        return {.ok = false,
                .command = CliCommand::Help,
                .error = "unexpected argument: " + std::string(args[1])};
    }

    const std::string_view arg = args[0];
    if (arg == "--help" || arg == "-h") {
        return {.ok = true, .command = CliCommand::Help, .error = {}};
    }
    if (arg == "--version") {
        return {.ok = true, .command = CliCommand::Version, .error = {}};
    }
    if (arg == "--health") {
        return {.ok = true, .command = CliCommand::Health, .error = {}};
    }
    return {.ok = false, .command = CliCommand::Help, .error = "unknown argument: " + std::string(arg)};
}

int run_cli(const CliParseResult& parsed, std::ostream& out, std::ostream& err) {
    if (!parsed.ok) {
        err << "netscope-engine: " << parsed.error << "\n\n" << kUsage;
        return kExitUsage;
    }

    switch (parsed.command) {
        case CliCommand::Help:
            out << kUsage;
            return kExitOk;
        case CliCommand::Version:
            out << kEngineVersion << '\n';
            return kExitOk;
        case CliCommand::Health:
            out << to_json(current_build_info()).dump() << '\n';
            return kExitOk;
    }
    return kExitUsage;
}

}  // namespace netscope
