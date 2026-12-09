#include "scanflow/protocol.hpp"

#include <exception>
#include <functional>
#include <string>
#include <unordered_map>

namespace scanflow {

namespace {

using json = nlohmann::json;
using CommandHandler = std::function<json(const json& payload)>;

json command_version(const json& /*payload*/) {
    return json{
        {"engine", "scanflow-engine"},
        {"version", SCANFLOW_ENGINE_VERSION},
        {"protocolVersion", kProtocolVersion},
        // Commands are added here as roadmap steps implement them (reconcile: step 6).
        {"commands", json::array({"version"})},
    };
}

// Command dispatch table: command name -> handler, O(1) average lookup.
const std::unordered_map<std::string, CommandHandler>& command_table() {
    static const std::unordered_map<std::string, CommandHandler> table{
        {"version", command_version},
    };
    return table;
}

}  // namespace

json make_error(std::string_view code, std::string_view message) {
    return json{
        {"ok", false},
        {"error", {{"code", std::string(code)}, {"message", std::string(message)}}},
    };
}

json handle_request(const json& request) {
    try {
        if (!request.is_object()) {
            return make_error(error_code::kInvalidRequest, "request must be a JSON object");
        }

        const auto version = request.find("protocolVersion");
        if (version == request.end() || !version->is_number_integer()) {
            return make_error(error_code::kInvalidRequest, "protocolVersion (integer) is required");
        }
        if (version->get<int>() != kProtocolVersion) {
            return make_error(error_code::kUnsupportedProtocol,
                              "unsupported protocolVersion; expected " +
                                  std::to_string(kProtocolVersion));
        }

        const auto command = request.find("command");
        if (command == request.end() || !command->is_string()) {
            return make_error(error_code::kInvalidRequest, "command (string) is required");
        }

        const auto& table = command_table();
        const auto handler = table.find(command->get<std::string>());
        if (handler == table.end()) {
            return make_error(error_code::kUnknownCommand,
                              "unknown command: " + command->get<std::string>());
        }

        const auto payload = request.find("payload");
        const json empty_payload = json::object();
        const json& payload_ref = payload == request.end() ? empty_payload : *payload;
        if (!payload_ref.is_object()) {
            return make_error(error_code::kInvalidRequest, "payload must be a JSON object");
        }

        return json{{"ok", true}, {"result", handler->second(payload_ref)}};
    } catch (const std::exception& ex) {
        return make_error(error_code::kInternal, ex.what());
    }
}

json handle_raw_request(std::string_view raw) {
    json request;
    try {
        request = json::parse(raw.begin(), raw.end());
    } catch (const json::parse_error&) {
        return make_error(error_code::kInvalidJson, "input is not valid JSON");
    }
    return handle_request(request);
}

}  // namespace scanflow
