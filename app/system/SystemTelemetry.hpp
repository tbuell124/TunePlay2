#pragma once

#include <algorithm>
#include <cmath>
#include <optional>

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
#else
  return std::nullopt;
#endif
}

}  // namespace tuneplay::system
