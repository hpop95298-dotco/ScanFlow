// scanflow-engine CLI
// Reads one JSON request from stdin and writes one JSON response to stdout.
// Exit code: 0 = ok response, 1 = error response.

#include <iostream>
#include <iterator>
#include <string>

#include "scanflow/protocol.hpp"

int main() {
    std::ios::sync_with_stdio(false);

    const std::string input{std::istreambuf_iterator<char>(std::cin),
                            std::istreambuf_iterator<char>()};

    const auto response = scanflow::handle_raw_request(input);
    std::cout << response.dump() << '\n';

    return response.value("ok", false) ? 0 : 1;
}
