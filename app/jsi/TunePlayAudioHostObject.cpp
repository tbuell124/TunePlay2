#include "TunePlayAudioHostObject.hpp"

#include <algorithm>
#include <cstdio>
#include <memory>
#include <stdexcept>
#include <utility>

#include "../audio/engine/MonotonicClock.hpp"

#if TUNEPLAY_ENABLE_TELEMETRY
#include "../system/SystemTelemetry.hpp"
#endif

namespace tuneplay::jsi {

namespace {
constexpr const char* kStart = "start";
constexpr const char* kStop = "stop";
constexpr const char* kPoll = "poll";
constexpr const char* kConfigure = "configure";
constexpr const char* kConsumeTelemetry = "consumeTelemetry";
constexpr const char* kIsRunning = "isRunning";

facebook::jsi::Object frameToObject(facebook::jsi::Runtime& runtime,
                                    const tuneplay::audio::dsp::PitchFrame& frame,
                                    double latencyMs) {
  auto object = facebook::jsi::Object(runtime);
  object.setProperty(runtime, "pitchHz", frame.pitchHz);
  object.setProperty(runtime, "cents", frame.cents);
  object.setProperty(runtime, "confidence", frame.confidence);
  object.setProperty(runtime, "rms", frame.rms);
  object.setProperty(runtime, "timestamp", frame.timestampSeconds);
  object.setProperty(runtime, "processedTimestamp", frame.processedTimestampSeconds);
  object.setProperty(runtime, "latencyMs", latencyMs);
  object.setProperty(runtime, "midiNote", frame.midiNote);
  object.setProperty(runtime, "noteName", frame.noteName);
  return object;
}

}  // namespace

TunePlayAudioHostObject::TunePlayAudioHostObject(
    std::shared_ptr<tuneplay::audio::engine::PitchEngine> engine)
    : engine_(std::move(engine)) {}

facebook::jsi::Value TunePlayAudioHostObject::get(facebook::jsi::Runtime& runtime,
                                                  const facebook::jsi::PropNameID& name) {
  const auto propName = name.utf8(runtime);
  if (propName == kStart) {
    return facebook::jsi::Function::createFromHostFunction(
        runtime, name, 0,
        [this](facebook::jsi::Runtime& rt, const facebook::jsi::Value&,
               const facebook::jsi::Value* args, size_t count) { return start(rt, args, count); });
  }
  if (propName == kStop) {
    return facebook::jsi::Function::createFromHostFunction(
        runtime, name, 0,
        [this](facebook::jsi::Runtime& rt, const facebook::jsi::Value&,
               const facebook::jsi::Value* args, size_t count) { return stop(rt, args, count); });
  }
  if (propName == kPoll) {
    return facebook::jsi::Function::createFromHostFunction(
        runtime, name, 0,
        [this](facebook::jsi::Runtime& rt, const facebook::jsi::Value&,
               const facebook::jsi::Value* args, size_t count) { return poll(rt, args, count); });
  }
  if (propName == kConfigure) {
    return facebook::jsi::Function::createFromHostFunction(
        runtime, name, 1,
        [this](facebook::jsi::Runtime& rt, const facebook::jsi::Value&,
               const facebook::jsi::Value* args, size_t count) { return configure(rt, args, count); });
  }
  if (propName == kConsumeTelemetry) {
    return facebook::jsi::Function::createFromHostFunction(
        runtime, name, 0,
        [this](facebook::jsi::Runtime& rt, const facebook::jsi::Value&,
               const facebook::jsi::Value*, size_t) { return consumeTelemetry(rt); });
  }
  if (propName == kIsRunning) {
    return facebook::jsi::Value(isRunning_);
  }
  return facebook::jsi::Value::undefined();
}

facebook::jsi::Value TunePlayAudioHostObject::start(facebook::jsi::Runtime&,
                                                    const facebook::jsi::Value*,
                                                    size_t) {
  isRunning_ = true;
  engine_->reset();
  return facebook::jsi::Value::undefined();
}

facebook::jsi::Value TunePlayAudioHostObject::stop(facebook::jsi::Runtime&,
                                                   const facebook::jsi::Value*,
                                                   size_t) {
  isRunning_ = false;
  engine_->reset();
  return facebook::jsi::Value::undefined();
}

facebook::jsi::Value TunePlayAudioHostObject::poll(facebook::jsi::Runtime& runtime,
                                                   const facebook::jsi::Value*,
                                                   size_t) {
  auto array = facebook::jsi::Array(runtime, 0);
  std::size_t index = 0;
  tuneplay::audio::dsp::PitchFrame frame{};
  const double nowSeconds = tuneplay::audio::engine::monotonicSeconds();
  while (engine_->popFrame(frame)) {
    const double latencyMs = std::max(0.0, (nowSeconds - frame.timestampSeconds) * 1000.0);
    const double processingMs =
        std::max(0.0, (frame.processedTimestampSeconds - frame.timestampSeconds) * 1000.0);
#if TUNEPLAY_ENABLE_TELEMETRY
    recordTelemetry(latencyMs, processingMs, frame.confidence);
#endif
    array.setValueAtIndex(runtime, index++, frameToObject(runtime, frame, latencyMs));
  }
#if TUNEPLAY_ENABLE_TELEMETRY
  flushTelemetryIfNeeded(nowSeconds);
#endif
  return array;
}

facebook::jsi::Value TunePlayAudioHostObject::configure(facebook::jsi::Runtime& runtime,
                                                        const facebook::jsi::Value* args,
                                                        size_t count) {
  if (count < 1 || !args[0].isObject()) {
    throw std::invalid_argument("configure requires an object");
  }

  auto configObject = args[0].asObject(runtime);
  auto config = engine_->configuration();

  if (configObject.hasProperty(runtime, "sampleRate")) {
    config.sampleRate = configObject.getProperty(runtime, "sampleRate").asNumber();
  }
  if (configObject.hasProperty(runtime, "windowSize")) {
    config.windowSize = static_cast<std::size_t>(configObject.getProperty(runtime, "windowSize").asNumber());
  }
  if (configObject.hasProperty(runtime, "hopSize")) {
    config.hopSize = static_cast<std::size_t>(configObject.getProperty(runtime, "hopSize").asNumber());
  }
  if (configObject.hasProperty(runtime, "confidenceThreshold")) {
    config.confidenceThreshold = configObject.getProperty(runtime, "confidenceThreshold").asNumber();
  }

  engine_->applyConfiguration(config);
  return facebook::jsi::Value::undefined();
}

facebook::jsi::Value TunePlayAudioHostObject::consumeTelemetry(facebook::jsi::Runtime& runtime) {
#if TUNEPLAY_ENABLE_TELEMETRY
  const auto size = telemetryQueue_.size();
  auto array = facebook::jsi::Array(runtime, size);
  std::size_t index = 0;
  for (const auto& event : telemetryQueue_) {
    auto object = facebook::jsi::Object(runtime);
    object.setProperty(runtime, "timestamp", event.timestampSeconds);
    object.setProperty(runtime, "frames", static_cast<double>(event.frameCount));
    object.setProperty(runtime, "avgLatencyMs", event.averageLatencyMs);
    object.setProperty(runtime, "maxLatencyMs", event.maxLatencyMs);
    object.setProperty(runtime, "avgProcessingMs", event.averageProcessingMs);
    object.setProperty(runtime, "avgConfidence", event.averageConfidence);
    object.setProperty(runtime, "cpuPercent", event.cpuPercent);
    object.setProperty(runtime, "memoryMb", event.memoryMb);
    object.setProperty(runtime, "batteryPercent", event.batteryPercent);
    object.setProperty(runtime, "thermalState", event.thermalState);
    array.setValueAtIndex(runtime, index++, object);
  }
  telemetryQueue_.clear();
  return array;
#else
  return facebook::jsi::Array(runtime, 0);
#endif
}

void installTunePlayAudioBinding(facebook::jsi::Runtime& runtime,
                                 std::shared_ptr<tuneplay::audio::engine::PitchEngine> engine) {
  auto hostObject = std::make_shared<TunePlayAudioHostObject>(std::move(engine));
  auto object = facebook::jsi::Object::createFromHostObject(runtime, hostObject);
  runtime.global().setProperty(runtime, "__tunePlayAudio", object);
}

#if TUNEPLAY_ENABLE_TELEMETRY
void TunePlayAudioHostObject::recordTelemetry(double latencyMs, double processingMs, double confidence) {
  if (telemetry_.count == 0) {
    telemetry_.startedAt = tuneplay::audio::engine::monotonicSeconds();
  }
  telemetry_.count += 1;
  telemetry_.latencySumMs += latencyMs;
  telemetry_.processingSumMs += processingMs;
  telemetry_.confidenceSum += confidence;
  telemetry_.latencyMaxMs = std::max(telemetry_.latencyMaxMs, latencyMs);
}

void TunePlayAudioHostObject::flushTelemetryIfNeeded(double nowSeconds) {
  if (telemetry_.count == 0) {
    return;
  }
  const bool reachedWindow = telemetry_.count >= 120;
  const bool reachedTime = telemetry_.startedAt > 0 && (nowSeconds - telemetry_.startedAt) >= 5.0;
  if (!reachedWindow && !reachedTime) {
    return;
  }

  const double averageLatency = telemetry_.latencySumMs / static_cast<double>(telemetry_.count);
  const double averageProcessing = telemetry_.processingSumMs / static_cast<double>(telemetry_.count);
  const double averageConfidence = telemetry_.confidenceSum / static_cast<double>(telemetry_.count);

  const auto resourceSample = tuneplay::system::sampleSystemTelemetry();

  TelemetryEvent event{};
  event.timestampSeconds = nowSeconds;
  event.frameCount = telemetry_.count;
  event.averageLatencyMs = averageLatency;
  event.maxLatencyMs = telemetry_.latencyMaxMs;
  event.averageProcessingMs = averageProcessing;
  event.averageConfidence = averageConfidence;

  if (resourceSample.has_value()) {
    event.cpuPercent = resourceSample->cpuPercent;
    event.memoryMb = resourceSample->memoryMb;
    event.batteryPercent = resourceSample->batteryPercent;
    event.thermalState = resourceSample->thermalState;
    std::printf(
        "[tuneplay][metrics] frames=%zu avgLatency=%.2fms maxLatency=%.2fms avgProcessing=%.2fms avgConfidence=%.2f cpu=%.1f%% memory=%.1fMB battery=%.0f%% thermal=%d\n",
        telemetry_.count, averageLatency, telemetry_.latencyMaxMs, averageProcessing, averageConfidence,
        resourceSample->cpuPercent >= 0.0 ? resourceSample->cpuPercent : -1.0,
        resourceSample->memoryMb >= 0.0 ? resourceSample->memoryMb : -1.0,
        resourceSample->batteryPercent >= 0.0 ? resourceSample->batteryPercent : -1.0,
        resourceSample->thermalState);
  } else {
    std::printf(
        "[tuneplay][metrics] frames=%zu avgLatency=%.2fms maxLatency=%.2fms avgProcessing=%.2fms avgConfidence=%.2f\n",
        telemetry_.count, averageLatency, telemetry_.latencyMaxMs, averageProcessing, averageConfidence);
  }

  telemetryQueue_.push_back(event);

  telemetry_ = {};
  tuneplay::system::resetSystemTelemetryState();
}
#endif

}  // namespace tuneplay::jsi
