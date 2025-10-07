#pragma once

#include <algorithm>
#include <cmath>
#include <fstream>
#include <optional>

#if defined(__ANDROID__)
#include <android/api-level.h>
#include <ctime>
#include <unistd.h>
#if __ANDROID_API__ >= 29
#include <android/thermal.h>
#endif
#endif

#include "../audio/engine/MonotonicClock.hpp"

#if defined(__APPLE__)
#include <TargetConditionals.h>
#include <mach/mach.h>
#if TARGET_OS_IOS
#include <objc/message.h>
#include <objc/runtime.h>
#endif
#endif

namespace tuneplay::system {

struct Sample {
  double cpuPercent{-1.0};
  double memoryMb{-1.0};
  double batteryPercent{-1.0};
  int thermalState{-1};
};

namespace detail {

struct TelemetryState {
  double lastCpuSeconds{0.0};
  double lastTimestampSeconds{0.0};
  bool hasCpuSample{false};
};

inline TelemetryState& telemetryState() {
  static TelemetryState state;
  return state;
}

#if defined(__APPLE__) && TARGET_OS_IOS
inline double fetchBatteryPercent() {
  Class deviceClass = objc_getClass("UIDevice");
  if (deviceClass == nullptr) {
    return -1.0;
  }
  using MsgSendNoArgs = id (*)(Class, SEL);
  MsgSendNoArgs sendNoArgs = reinterpret_cast<MsgSendNoArgs>(objc_msgSend);
  id device = sendNoArgs(deviceClass, sel_registerName("currentDevice"));
  if (device == nullptr) {
    return -1.0;
  }

  using MsgSendBool = void (*)(id, SEL, bool);
  MsgSendBool setBatteryMonitoring = reinterpret_cast<MsgSendBool>(objc_msgSend);
  setBatteryMonitoring(device, sel_registerName("setBatteryMonitoringEnabled:"), true);

  using MsgSendFloat = float (*)(id, SEL);
  MsgSendFloat batteryLevel = reinterpret_cast<MsgSendFloat>(objc_msgSend);
  const double level = static_cast<double>(batteryLevel(device, sel_registerName("batteryLevel")));
  if (level < 0.0) {
    return -1.0;
  }
  return level * 100.0;
}

inline int fetchThermalState() {
  Class processInfoClass = objc_getClass("NSProcessInfo");
  if (processInfoClass == nullptr) {
    return -1;
  }
  using MsgSendNoArgs = id (*)(Class, SEL);
  MsgSendNoArgs sendNoArgs = reinterpret_cast<MsgSendNoArgs>(objc_msgSend);
  id processInfo = sendNoArgs(processInfoClass, sel_registerName("processInfo"));
  if (processInfo == nullptr) {
    return -1;
  }
  SEL thermalSelector = sel_registerName("thermalState");
  if (!class_respondsToSelector(object_getClass(processInfo), thermalSelector)) {
    return -1;
  }
  using MsgSendInteger = long (*)(id, SEL);
  MsgSendInteger thermalState = reinterpret_cast<MsgSendInteger>(objc_msgSend);
  return static_cast<int>(thermalState(processInfo, thermalSelector));
}
#endif

#if defined(__ANDROID__)
/**
 * Reads the CPU time consumed by the current process so we can calculate usage deltas across
 * successive telemetry samples. The value is returned in seconds and includes both user and kernel
 * time.
 */
inline std::optional<double> fetchProcessCpuSeconds() {
  timespec ts{};
  if (clock_gettime(CLOCK_PROCESS_CPUTIME_ID, &ts) != 0) {
    return std::nullopt;
  }
  return static_cast<double>(ts.tv_sec) + static_cast<double>(ts.tv_nsec) / 1'000'000'000.0;
}

/**
 * Reads the resident set size for the app process by parsing /proc/self/statm. The value is
 * converted to megabytes for consistency with the iOS telemetry payload.
 */
inline std::optional<double> fetchResidentMemoryMb() {
  const long pageSize = sysconf(_SC_PAGESIZE);
  if (pageSize <= 0) {
    return std::nullopt;
  }

  std::ifstream statm("/proc/self/statm");
  if (!statm.is_open()) {
    return std::nullopt;
  }

  long totalPages = 0;
  long residentPages = 0;
  statm >> totalPages >> residentPages;
  if (statm.fail() || residentPages < 0) {
    return std::nullopt;
  }

  const double bytes = static_cast<double>(residentPages) * static_cast<double>(pageSize);
  return bytes / (1024.0 * 1024.0);
}

/**
 * Returns the battery percentage by reading the standard sysfs power supply capacity node. When the
 * file is missing (e.g. emulator or devices that hide the metric) the function falls back to -1.
 */
inline double fetchBatteryPercent() {
  std::ifstream capacity("/sys/class/power_supply/battery/capacity");
  if (!capacity.is_open()) {
    return -1.0;
  }

  double percent = -1.0;
  capacity >> percent;
  if (capacity.fail()) {
    return -1.0;
  }

  return std::clamp(percent, 0.0, 100.0);
}

/**
 * Returns the Android thermal status when the platform API exposes it (API 29+). The value mirrors
 * the enum published by the `AThermalStatus` documentation. Older versions report -1 to indicate an
 * unknown state.
 */
inline int fetchThermalState() {
#if __ANDROID_API__ >= 29
  if (AThermalManager* manager = AThermal_acquireManager()) {
    const auto status = AThermal_getCurrentThermalStatus(manager);
    AThermal_releaseManager(manager);
    return static_cast<int>(status);
  }
#endif
  return -1;
}
#endif

}  // namespace detail

inline void resetSystemTelemetryState() {
  detail::telemetryState() = {};
}

inline std::optional<Sample> sampleSystemTelemetry() {
#if defined(__APPLE__)
  detail::TelemetryState& state = detail::telemetryState();

  mach_task_basic_info_data_t taskInfo;
  mach_msg_type_number_t count = MACH_TASK_BASIC_INFO_COUNT;
  const kern_return_t result = task_info(mach_task_self(), MACH_TASK_BASIC_INFO,
                                         reinterpret_cast<task_info_t>(&taskInfo), &count);
  if (result != KERN_SUCCESS) {
    return std::nullopt;
  }

  Sample sample{};
  sample.memoryMb = static_cast<double>(taskInfo.resident_size) / (1024.0 * 1024.0);

  const double userSeconds = static_cast<double>(taskInfo.user_time.seconds) +
                             static_cast<double>(taskInfo.user_time.microseconds) / 1'000'000.0;
  const double systemSeconds = static_cast<double>(taskInfo.system_time.seconds) +
                               static_cast<double>(taskInfo.system_time.microseconds) / 1'000'000.0;
  const double cpuSeconds = userSeconds + systemSeconds;
  const double nowSeconds = tuneplay::audio::engine::monotonicSeconds();

  if (state.hasCpuSample) {
    const double deltaCpu = cpuSeconds - state.lastCpuSeconds;
    const double deltaTime = nowSeconds - state.lastTimestampSeconds;
    if (deltaTime > 0.0) {
      sample.cpuPercent = std::max(0.0, (deltaCpu / deltaTime) * 100.0);
    }
  }

  state.lastCpuSeconds = cpuSeconds;
  state.lastTimestampSeconds = nowSeconds;
  state.hasCpuSample = true;

#if TARGET_OS_IOS
  sample.batteryPercent = detail::fetchBatteryPercent();
  sample.thermalState = detail::fetchThermalState();
#else
  sample.batteryPercent = -1.0;
  sample.thermalState = -1;
#endif

  return sample;
#elif defined(__ANDROID__)
  detail::TelemetryState& state = detail::telemetryState();

  Sample sample{};

  // Compute CPU utilisation by tracking deltas of the POSIX process clock.
  const auto cpuSecondsOpt = detail::fetchProcessCpuSeconds();
  const double nowSeconds = tuneplay::audio::engine::monotonicSeconds();
  if (cpuSecondsOpt.has_value()) {
    if (state.hasCpuSample) {
      const double deltaCpu = cpuSecondsOpt.value() - state.lastCpuSeconds;
      const double deltaTime = nowSeconds - state.lastTimestampSeconds;
      if (deltaTime > 0.0) {
        sample.cpuPercent = std::max(0.0, (deltaCpu / deltaTime) * 100.0);
      }
    }

    state.lastCpuSeconds = cpuSecondsOpt.value();
    state.lastTimestampSeconds = nowSeconds;
    state.hasCpuSample = true;
  }

  // Populate resident memory when /proc is available.
  if (const auto residentMb = detail::fetchResidentMemoryMb(); residentMb.has_value()) {
    sample.memoryMb = residentMb.value();
  }

  sample.batteryPercent = detail::fetchBatteryPercent();
  sample.thermalState = detail::fetchThermalState();

  return sample;
#else
  return std::nullopt;
#endif
}

}  // namespace tuneplay::system
