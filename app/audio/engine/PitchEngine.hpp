#pragma once

#include <cstddef>
#include <mutex>

#include "../dsp/pitch_types.hpp"

namespace tuneplay::audio::engine {

// Lightweight placeholder pitch engine. The production DSP pipeline is
// disconnected from the current React Native foundation, so the engine only
// stores configuration data and exposes a stable API for the native bridges.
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

  [[nodiscard]] bool popFrame(tuneplay::audio::dsp::PitchFrame& frame);

  void reset();

  [[nodiscard]] Configuration configuration() const;

  void applyConfiguration(const Configuration& configuration);

 private:
  mutable std::mutex mutex_;
  Configuration configuration_;
};

}  // namespace tuneplay::audio::engine
