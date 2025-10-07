#pragma once

#include <jsi/jsi.h>

#include <cstddef>
#include <memory>
#include <vector>

#include "../audio/engine/PitchEngine.hpp"

#ifndef TUNEPLAY_ENABLE_TELEMETRY
#if defined(NDEBUG)
#define TUNEPLAY_ENABLE_TELEMETRY 0
#else
#define TUNEPLAY_ENABLE_TELEMETRY 1
#endif
#endif

namespace tuneplay::jsi {

class TunePlayAudioHostObject : public facebook::jsi::HostObject {
 public:
  explicit TunePlayAudioHostObject(std::shared_ptr<tuneplay::audio::engine::PitchEngine> engine);

  facebook::jsi::Value get(facebook::jsi::Runtime& runtime, const facebook::jsi::PropNameID& name) override;

  void set(facebook::jsi::Runtime&, const facebook::jsi::PropNameID&, const facebook::jsi::Value&) override {}

 private:
  facebook::jsi::Value start(facebook::jsi::Runtime& runtime, const facebook::jsi::Value* args, size_t count);
  facebook::jsi::Value stop(facebook::jsi::Runtime& runtime, const facebook::jsi::Value* args, size_t count);
  facebook::jsi::Value poll(facebook::jsi::Runtime& runtime, const facebook::jsi::Value* args, size_t count);
  facebook::jsi::Value configure(facebook::jsi::Runtime& runtime, const facebook::jsi::Value* args, size_t count);

  std::shared_ptr<tuneplay::audio::engine::PitchEngine> engine_;
  bool isRunning_{false};
#if TUNEPLAY_ENABLE_TELEMETRY
  struct TelemetryBucket {
    double startedAt{0.0};
    std::size_t count{0};
    double latencySumMs{0.0};
    double latencyMaxMs{0.0};
    double processingSumMs{0.0};
    double confidenceSum{0.0};
  };

  struct TelemetryEvent {
    double timestampSeconds{0.0};
    std::size_t frameCount{0};
    double averageLatencyMs{0.0};
    double maxLatencyMs{0.0};
    double averageProcessingMs{0.0};
    double averageConfidence{0.0};
    double cpuPercent{-1.0};
    double memoryMb{-1.0};
    double batteryPercent{-1.0};
    int thermalState{-1};
  };

  void recordTelemetry(double latencyMs, double processingMs, double confidence);
  void flushTelemetryIfNeeded(double nowSeconds);

  TelemetryBucket telemetry_{};
  std::vector<TelemetryEvent> telemetryQueue_{};
#else
  void recordTelemetry(double, double, double) {}
  void flushTelemetryIfNeeded(double) {}
#endif
  facebook::jsi::Value consumeTelemetry(facebook::jsi::Runtime& runtime);
};

void installTunePlayAudioBinding(facebook::jsi::Runtime& runtime,
                                 std::shared_ptr<tuneplay::audio::engine::PitchEngine> engine);

}  // namespace tuneplay::jsi
