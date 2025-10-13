cmake_minimum_required(VERSION 3.20)
project(pitch_engine_harness LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_EXPORT_COMPILE_COMMANDS ON)

set(TUNEPLAY_ROOT ${CMAKE_CURRENT_SOURCE_DIR}/../..)

add_library(tuneplay_pitch_engine STATIC
  ${TUNEPLAY_ROOT}/app/audio/engine/PitchEngine.cpp
  ${TUNEPLAY_ROOT}/app/audio/engine/MonotonicClock.cpp
  ${TUNEPLAY_ROOT}/app/audio/dsp/pitch_yin.cpp
  ${TUNEPLAY_ROOT}/app/audio/dsp/pitch_mpm.cpp
  ${TUNEPLAY_ROOT}/app/audio/dsp/real_cepstrum_guard.cpp
)

target_include_directories(tuneplay_pitch_engine PUBLIC
  ${TUNEPLAY_ROOT}/app/audio/engine
  ${TUNEPLAY_ROOT}/app/audio/dsp
)

target_compile_definitions(tuneplay_pitch_engine PUBLIC
  TUNEPLAY_PITCH_ENGINE_HARNESS=1
)

add_executable(pitch-engine-harness
  src/main.cpp
  src/WavFileReader.cpp
)

target_link_libraries(pitch-engine-harness PRIVATE tuneplay_pitch_engine)

target_include_directories(pitch-engine-harness PRIVATE src)

add_executable(pitch-engine-tests
  tests/PitchEngineHarnessTests.cpp
  tests/TestHelpers.cpp
)

target_link_libraries(pitch-engine-tests PRIVATE tuneplay_pitch_engine)

target_include_directories(pitch-engine-tests PRIVATE tests src)

include(CTest)
if(BUILD_TESTING)
  add_test(NAME pitch-engine-unit-tests COMMAND pitch-engine-tests)
endif()
