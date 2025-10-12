#pragma once

#include <atomic>
#include <memory>
#include <mutex>
#include <vector>

#include "../dsp/pitch_mpm.hpp"
#include "../dsp/pitch_types.hpp"
#include "../dsp/pitch_yin.hpp"
#include "../dsp/real_cepstrum_guard.hpp"
#include "PitchMath.hpp"
#include "RingBuffer.hpp"

namespace tuneplay::audio::engine {

class PitchEngine {
 public:
  struct Configuration {
    double sampleRate{48000.0};
    std::size_t windowSize{1536};
    std::size_t hopSize{96};
    double confidenceThreshold{0.6};
  };

  explicit PitchEngine(const Configuration& configuration);

  void process(const float* data, std::size_t frameCount, double timestampSeconds);

  [[nodiscard]] bool popFrame(dsp::PitchFrame& frame);

  void reset();

  [[nodiscard]] Configuration configuration() const;

  void applyConfiguration(const Configuration& configuration);

 private:
  void updateDetectors();
  void applyWindow(std::vector<float>& buffer) const;
  dsp::PitchFrame buildFrame(const dsp::PitchEstimate& estimate, double rms, double timestamp) const;

  Configuration configuration_;
  std::unique_ptr<dsp::PitchYin> yin_;
  std::unique_ptr<dsp::PitchMpm> mpm_;
  std::unique_ptr<dsp::RealCepstrumGuard> cepstrumGuard_;
  std::vector<float> windowBuffer_;
  std::vector<float> hannWindow_;
  std::vector<float> accumulationBuffer_;
  std::size_t accumulated_{0};
  double lastTimestamp_{0.0};
  engine::RingBuffer<dsp::PitchFrame> ringBuffer_;
  mutable std::mutex configurationMutex_;
  Configuration pendingConfiguration_{};
  bool hasPendingConfiguration_{false};
  std::atomic<bool> configurationDirty_{false};
  std::atomic<bool> resetRequested_{false};
};

}  // namespace tuneplay::audio::engine
