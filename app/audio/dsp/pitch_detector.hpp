#pragma once

#include <span>

#include "pitch_types.hpp"

namespace tuneplay::audio::dsp {

class PitchDetector {
 public:
  explicit PitchDetector(double sampleRate, std::size_t windowSize)
      : sampleRate_(sampleRate), windowSize_(windowSize) {}
  virtual ~PitchDetector() = default;

  [[nodiscard]] std::size_t windowSize() const { return windowSize_; }

  [[nodiscard]] double sampleRate() const { return sampleRate_; }

  virtual PitchEstimate detect(std::span<const float> samples) = 0;

 protected:
  double sampleRate_;
  std::size_t windowSize_;
};

}  // namespace tuneplay::audio::dsp
