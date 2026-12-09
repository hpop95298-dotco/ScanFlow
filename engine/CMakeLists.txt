cmake_minimum_required(VERSION 3.24)

project(scanflow_engine
  VERSION 0.1.0
  DESCRIPTION "ScanFlow Engine — stateless algorithmic core (Scan Smarter. Manage Better.)"
  LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

option(SCANFLOW_ENGINE_BUILD_TESTS "Build engine unit tests" ON)

include(FetchContent)

# JSON I/O — the engine's only interface with the API.
FetchContent_Declare(nlohmann_json
  URL https://github.com/nlohmann/json/releases/download/v3.11.3/json.tar.xz
  URL_HASH SHA256=d6c65aca6b1ed68e7a182f4757257b107ae403032760ed6ef121c9d55e81757d
  DOWNLOAD_EXTRACT_TIMESTAMP TRUE)
FetchContent_MakeAvailable(nlohmann_json)

if(MSVC)
  set(SCANFLOW_WARNINGS /W4 /permissive- /utf-8)
else()
  set(SCANFLOW_WARNINGS -Wall -Wextra -Wpedantic -Wconversion)
endif()

# Core library: pure functions, no I/O, no database access.
add_library(scanflow_core
  src/protocol.cpp)
target_include_directories(scanflow_core PUBLIC include)
target_link_libraries(scanflow_core PUBLIC nlohmann_json::nlohmann_json)
target_compile_options(scanflow_core PRIVATE ${SCANFLOW_WARNINGS})
target_compile_definitions(scanflow_core PUBLIC
  SCANFLOW_ENGINE_VERSION="${PROJECT_VERSION}")

# CLI: reads one JSON request from stdin, writes one JSON response to stdout.
add_executable(scanflow-engine src/main.cpp)
target_link_libraries(scanflow-engine PRIVATE scanflow_core)
target_compile_options(scanflow-engine PRIVATE ${SCANFLOW_WARNINGS})

if(SCANFLOW_ENGINE_BUILD_TESTS)
  enable_testing()
  set(gtest_force_shared_crt ON CACHE BOOL "" FORCE)
  set(INSTALL_GTEST OFF CACHE BOOL "" FORCE)
  FetchContent_Declare(googletest
    URL https://github.com/google/googletest/archive/refs/tags/v1.15.2.tar.gz
    URL_HASH SHA256=7b42b4d6ed48810c5362c265a17faebe90dc2373c885e5216439d37927f02926
    DOWNLOAD_EXTRACT_TIMESTAMP TRUE)
  FetchContent_MakeAvailable(googletest)

  add_executable(scanflow_engine_tests tests/protocol_test.cpp)
  target_link_libraries(scanflow_engine_tests PRIVATE scanflow_core GTest::gtest_main)
  target_compile_options(scanflow_engine_tests PRIVATE ${SCANFLOW_WARNINGS})

  include(GoogleTest)
  # Discover tests when ctest runs, not at build time, so building never requires
  # executing a freshly linked binary.
  gtest_discover_tests(scanflow_engine_tests DISCOVERY_MODE PRE_TEST)
endif()
