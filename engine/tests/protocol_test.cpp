#include <gtest/gtest.h>

#include "scanflow/protocol.hpp"

using nlohmann::json;
using scanflow::handle_raw_request;
using scanflow::handle_request;

namespace {

std::string error_code_of(const json& response) {
    return response.at("error").at("code").get<std::string>();
}

}  // namespace

TEST(Protocol, VersionCommandReturnsEngineInfo) {
    const auto response = handle_request({{"protocolVersion", 1}, {"command", "version"}});
    ASSERT_TRUE(response.at("ok").get<bool>());
    const auto& result = response.at("result");
    EXPECT_EQ(result.at("engine"), "scanflow-engine");
    EXPECT_EQ(result.at("protocolVersion"), 1);
    EXPECT_EQ(result.at("version"), SCANFLOW_ENGINE_VERSION);
}

TEST(Protocol, RejectsInvalidJson) {
    const auto response = handle_raw_request("{not json");
    EXPECT_FALSE(response.at("ok").get<bool>());
    EXPECT_EQ(error_code_of(response), "INVALID_JSON");
}

TEST(Protocol, RejectsNonObjectRequest) {
    EXPECT_EQ(error_code_of(handle_raw_request("[1,2,3]")), "INVALID_REQUEST");
}

TEST(Protocol, RequiresProtocolVersion) {
    EXPECT_EQ(error_code_of(handle_request({{"command", "version"}})), "INVALID_REQUEST");
}

TEST(Protocol, RejectsUnsupportedProtocolVersion) {
    EXPECT_EQ(error_code_of(handle_request({{"protocolVersion", 99}, {"command", "version"}})),
              "UNSUPPORTED_PROTOCOL");
}

TEST(Protocol, RejectsUnknownCommand) {
    const auto response = handle_request({{"protocolVersion", 1}, {"command", "teleport"}});
    EXPECT_EQ(error_code_of(response), "UNKNOWN_COMMAND");
}

TEST(Protocol, RejectsNonObjectPayload) {
    const auto response =
        handle_request({{"protocolVersion", 1}, {"command", "version"}, {"payload", 42}});
    EXPECT_EQ(error_code_of(response), "INVALID_REQUEST");
}
