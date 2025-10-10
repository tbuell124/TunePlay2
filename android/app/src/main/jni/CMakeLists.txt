cmake_minimum_required(VERSION 3.22.1)
project(tuneplayaudio LANGUAGES C CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_POSITION_INDEPENDENT_CODE ON)

set(PROJECT_ROOT ${CMAKE_SOURCE_DIR}/../../../../..)
set(APP_ROOT ${PROJECT_ROOT}/app)
set(NODE_MODULES_DIR ${PROJECT_ROOT}/node_modules)

set(SHARED_SOURCES
  ${APP_ROOT}/audio/engine/PitchEngine.cpp
  ${APP_ROOT}/audio/engine/MonotonicClock.cpp
  ${APP_ROOT}/audio/dsp/pitch_yin.cpp
  ${APP_ROOT}/audio/dsp/pitch_mpm.cpp
  ${APP_ROOT}/audio/dsp/real_cepstrum_guard.cpp
  ${APP_ROOT}/jsi/TunePlayAudioHostObject.cpp
  ${CMAKE_SOURCE_DIR}/OboeAudioEngine.cpp
  ${CMAKE_SOURCE_DIR}/TunePlayAudioModule.cpp
)

add_library(tuneplayaudio SHARED ${SHARED_SOURCES})

target_include_directories(tuneplayaudio
  PRIVATE
    ${APP_ROOT}
    ${APP_ROOT}/audio
    ${APP_ROOT}/audio/engine
    ${APP_ROOT}/audio/dsp
    ${APP_ROOT}/jsi
    ${CMAKE_SOURCE_DIR}
    ${NODE_MODULES_DIR}/react-native/ReactCommon
    ${NODE_MODULES_DIR}/react-native/ReactCommon/jsi
)

find_package(oboe REQUIRED CONFIG)

find_library(log-lib log)
find_library(android-lib android)

target_link_libraries(tuneplayaudio
  PRIVATE
    oboe::oboe
    ${log-lib}
    ${android-lib}
)

target_compile_options(tuneplayaudio PRIVATE
  -Wall
  -Wextra
  -Wpedantic
  -Werror
)
