#pragma once

#include <vector>

#include "pitch_detector.hpp"

namespace tuneplay::audio::dsp {

class PitchMpm : public PitchDetector {
 public:
  PitchMpm(double sampleRate, std::size_t windowSize);

  PitchEstimate detect(std::span<const float> samples) override;

 private:
  PitchEstimate pickPeak(const std::vector<double>& nsdf);

  std::vector<double> nsdfBuffer_;
};

}  // namespace tuneplay::audio::dsp
