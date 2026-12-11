#include <doctest/doctest.h>

#include <array>
#include <sstream>
#include <string_view>

#include <nlohmann/json.hpp>

#include "netscope/cli.hpp"
#include "netscope/version.hpp"

using netscope::CliCommand;
using netscope::parse_cli;

TEST_CASE("parse_cli recognises known commands") {
    const std::array<std::string_view, 1> health{"--health"};
    const auto r = parse_cli(health);
    CHECK(r.ok);
    CHECK(r.command == CliCommand::Health);

    const std::array<std::string_view, 1> version{"--version"};
    CHECK(parse_cli(version).command == CliCommand::Version);

    const std::array<std::string_view, 1> help{"-h"};
    CHECK(parse_cli(help).command == CliCommand::Help);
}

TEST_CASE("parse_cli rejects empty, unknown and extra arguments") {
    CHECK_FALSE(parse_cli({}).ok);

    const std::array<std::string_view, 1> unknown{"--capture-everything"};
    const auto r = parse_cli(unknown);
    CHECK_FALSE(r.ok);
    CHECK(r.error.find("--capture-everything") != std::string::npos);

    const std::array<std::string_view, 2> extra{"--health", "; rm -rf /"};
    CHECK_FALSE(parse_cli(extra).ok);
}

TEST_CASE("run_cli --health writes one line of valid JSON") {
    const std::array<std::string_view, 1> health{"--health"};
    std::ostringstream out;
    std::ostringstream err;
    const int code = netscope::run_cli(parse_cli(health), out, err);
    CHECK(code == netscope::kExitOk);
    CHECK(err.str().empty());

    const auto text = out.str();
    REQUIRE_FALSE(text.empty());
    CHECK(text.back() == '\n');
    CHECK(text.find('\n') == text.size() - 1);  // exactly one line (NDJSON-friendly)
    const auto j = nlohmann::json::parse(text);
    CHECK(j.at("version") == netscope::kEngineVersion);
}

TEST_CASE("run_cli reports usage errors with exit code 2 on stderr") {
    const std::array<std::string_view, 1> unknown{"--nope"};
    std::ostringstream out;
    std::ostringstream err;
    CHECK(netscope::run_cli(parse_cli(unknown), out, err) == netscope::kExitUsage);
    CHECK(out.str().empty());
    CHECK(err.str().find("unknown argument") != std::string::npos);
}
