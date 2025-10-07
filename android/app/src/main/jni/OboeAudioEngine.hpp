#pragma once

#include <atomic>
#include <memory>
#include <mutex>

#include <oboe/Oboe.h>

#include "../../../app/audio/engine/PitchEngine.hpp"

namespace tuneplay::audio::android {

/**
 * Thin wrapper around Oboe that captures microphone audio and forwards it to the shared PitchEngine
 * instance. The class is responsible for opening the low-latency input stream, handling error
 * callbacks, and translating timestamps into seconds.
 */
class OboeAudioEngine : public oboe::AudioStreamCallback {
 public:
  explicit OboeAudioEngine(std::shared_ptr<tuneplay::audio::engine::PitchEngine> pitchEngine);
  ~OboeAudioEngine() override;

  /** Starts or restarts the input stream with the current PitchEngine configuration. */
  bool start();

  /** Stops the active input stream and releases resources. */
  void stop();

  /** Returns true if an input stream is currently active. */
  [[nodiscard]] bool isRunning() const { return started_.load(); }

  oboe::DataCallbackResult onAudioReady(oboe::AudioStream* stream, void* audioData,
                                        int32_t numFrames) override;
  void onErrorAfterClose(oboe::AudioStream* stream, oboe::Result error) override;

 private:
  bool openStreamLocked();
  void closeStreamLocked();
  double resolveTimestampSeconds(oboe::AudioStream* stream, int32_t numFrames) const;

  std::shared_ptr<tuneplay::audio::engine::PitchEngine> pitchEngine_;
  std::shared_ptr<oboe::AudioStream> stream_;
  mutable std::mutex mutex_;
  std::atomic<bool> started_{false};
};

}  // namespace tuneplay::audio::android
