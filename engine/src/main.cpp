#include <exception>
#include <iostream>
#include <string_view>
#include <vector>

#include "netscope/cli.hpp"

int main(int argc, char** argv) {
    try {
        std::vector<std::string_view> args;
        args.reserve(argc > 1 ? static_cast<std::size_t>(argc - 1) : 0U);
        for (int i = 1; i < argc; ++i) {
            args.emplace_back(argv[i]);
        }
        const auto parsed = netscope::parse_cli(args);
        return netscope::run_cli(parsed, std::cout, std::cerr);
    } catch (const std::exception& ex) {
        std::cerr << "netscope-engine: fatal: " << ex.what() << '\n';
        return 1;
    } catch (...) {
        std::cerr << "netscope-engine: fatal: unknown exception\n";
        return 1;
    }
}
