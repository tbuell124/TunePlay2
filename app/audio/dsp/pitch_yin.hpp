#pragma once

#include <vector>

#include "pitch_detector.hpp"

namespace tuneplay::audio::dsp {

class PitchYin : public PitchDetector {
 public:
  PitchYin(double sampleRate, std::size_t windowSize, double threshold = 0.1);

  PitchEstimate detect(std::span<const float> samples) override;

 private:
  PitchEstimate pickPeriod(const std::vector<double>& cmndf);

  double threshold_;
  std::vector<double> differenceBuffer_;
  std::vector<double> cmndfBuffer_;
};

}  // namespace tuneplay::audio::dsp
