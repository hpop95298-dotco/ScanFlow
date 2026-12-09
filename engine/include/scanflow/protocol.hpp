#pragma once

// ScanFlow Engine — request/response protocol.
//
// The engine is stateless: the API sends one JSON request on stdin and receives
// one JSON response on stdout. PostgreSQL remains the single source of truth;
// the engine never persists anything.
//
// Request:  { "protocolVersion": 1, "command": "<name>", "payload": { ... } }
// Response: { "ok": true,  "result": { ... } }
//        or { "ok": false, "error": { "code": "<CODE>", "message": "<text>" } }

#include <string>
#include <string_view>

#include <nlohmann/json.hpp>

namespace scanflow {

inline constexpr int kProtocolVersion = 1;

/// Error codes are stable identifiers the API can branch on.
namespace error_code {
inline constexpr std::string_view kInvalidJson = "INVALID_JSON";
inline constexpr std::string_view kInvalidRequest = "INVALID_REQUEST";
inline constexpr std::string_view kUnsupportedProtocol = "UNSUPPORTED_PROTOCOL";
inline constexpr std::string_view kUnknownCommand = "UNKNOWN_COMMAND";
inline constexpr std::string_view kInternal = "INTERNAL_ERROR";
}  // namespace error_code

/// Handles an already-parsed request. Never throws: all failures become error responses.
nlohmann::json handle_request(const nlohmann::json& request);

/// Parses raw input text and handles it. Never throws.
nlohmann::json handle_raw_request(std::string_view raw);

nlohmann::json make_error(std::string_view code, std::string_view message);

}  // namespace scanflow
