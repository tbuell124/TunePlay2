#include "OboeAudioEngine.hpp"

#include <android/log.h>

#include "../../../app/audio/engine/MonotonicClock.hpp"

namespace tuneplay::audio::android {
namespace {
constexpr const char* kTag = "TunePlayAudio";
constexpr int32_t kChannelCount = 1;
}  // namespace

OboeAudioEngine::OboeAudioEngine(std::shared_ptr<tuneplay::audio::engine::PitchEngine> pitchEngine)
    : pitchEngine_(std::move(pitchEngine)) {}

OboeAudioEngine::~OboeAudioEngine() { stop(); }

OboeAudioEngine::StartResult OboeAudioEngine::start() {
  std::lock_guard<std::mutex> lock(mutex_);
  if (!pitchEngine_) {
    __android_log_print(ANDROID_LOG_ERROR, kTag, "PitchEngine is null; cannot start audio");
    return {StartStatus::PitchEngineUnavailable};
  }

  if (!openStreamLocked()) {
    closeStreamLocked();
    return {StartStatus::StreamOpenFailed};
  }

  const auto result = stream_->requestStart();
  if (result != oboe::Result::OK) {
    __android_log_print(ANDROID_LOG_ERROR, kTag, "Failed to start Oboe stream: %s",
                        oboe::convertToText(result));
    closeStreamLocked();
    return {StartStatus::StreamStartFailed};
  }

  started_.store(true);
  return {StartStatus::Success};
}

void OboeAudioEngine::stop() {
  std::lock_guard<std::mutex> lock(mutex_);
  if (stream_) {
    stream_->requestStop();
  }
  closeStreamLocked();
  started_.store(false);
}

bool OboeAudioEngine::openStreamLocked() {
  oboe::AudioStreamBuilder builder;
  auto configuration = pitchEngine_->configuration();

  builder.setDirection(oboe::Direction::Input)
      ->setPerformanceMode(oboe::PerformanceMode::LowLatency)
      ->setSharingMode(oboe::SharingMode::Exclusive)
      ->setFormat(oboe::AudioFormat::Float)
      ->setChannelCount(kChannelCount)
      ->setSampleRate(static_cast<int32_t>(configuration.sampleRate))
      ->setFramesPerCallback(static_cast<int32_t>(configuration.hopSize))
      ->setInputPreset(oboe::InputPreset::VoicePerformance)
      ->setDataCallback(this)
      ->setErrorCallback(this);

  auto result = builder.openManagedStream(stream_);
  if (result != oboe::Result::OK || !stream_) {
    __android_log_print(ANDROID_LOG_ERROR, kTag, "Failed to open Oboe stream: %s",
                        oboe::convertToText(result));
    stream_.reset();
    return false;
  }

  if (stream_->getFormat() != oboe::AudioFormat::Float) {
    __android_log_print(ANDROID_LOG_WARN, kTag, "Oboe stream is not float; using fallback conversion");
  }

  return true;
}

void OboeAudioEngine::closeStreamLocked() {
  if (stream_) {
    stream_->close();
    stream_.reset();
  }
}

oboe::DataCallbackResult OboeAudioEngine::onAudioReady(oboe::AudioStream* stream, void* audioData,
                                                       int32_t numFrames) {
  if (!pitchEngine_ || audioData == nullptr || numFrames <= 0) {
    return oboe::DataCallbackResult::Continue;
  }

  float* floatData = static_cast<float*>(audioData);
  const double timestampSeconds = resolveTimestampSeconds(stream, numFrames);
  pitchEngine_->process(floatData, static_cast<std::size_t>(numFrames), timestampSeconds);

  return oboe::DataCallbackResult::Continue;
}

void OboeAudioEngine::onErrorAfterClose(oboe::AudioStream*, oboe::Result error) {
  __android_log_print(ANDROID_LOG_ERROR, kTag, "Stream closed after error: %s",
                      oboe::convertToText(error));
  started_.store(false);
}

double OboeAudioEngine::resolveTimestampSeconds(oboe::AudioStream* stream, int32_t numFrames) const {
  if (!stream) {
    return tuneplay::audio::engine::monotonicSeconds();
  }

  int64_t framePosition = 0;
  int64_t timeNanoseconds = 0;
  const auto result = stream->getTimestamp(CLOCK_MONOTONIC, &framePosition, &timeNanoseconds);
  if (result == oboe::Result::OK && timeNanoseconds > 0) {
    const double timestampSeconds = static_cast<double>(timeNanoseconds) / 1'000'000'000.0;
    const int64_t framesRead = stream->getFramesRead();
    const double frameDelta = static_cast<double>(framesRead - framePosition + numFrames);
    const double sampleRate = static_cast<double>(stream->getSampleRate());
    if (sampleRate > 0.0) {
      return timestampSeconds + frameDelta / sampleRate;
    }
    return timestampSeconds;
  }

  return tuneplay::audio::engine::monotonicSeconds();
}

}  // namespace tuneplay::audio::android
