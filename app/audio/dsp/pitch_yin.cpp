#include "pitch_yin.hpp"

#include <algorithm>
#include <cmath>

namespace tuneplay::audio::dsp {

PitchYin::PitchYin(double sampleRate, std::size_t windowSize, double threshold)
    : PitchDetector(sampleRate, windowSize),
      threshold_(threshold),
      differenceBuffer_(windowSize, 0.0),
      cmndfBuffer_(windowSize, 0.0) {}

PitchEstimate PitchYin::detect(std::span<const float> samples) {
  const auto size = samples.size();
  if (size < windowSize_) {
    return {};
  }

  std::fill(differenceBuffer_.begin(), differenceBuffer_.end(), 0.0);
  std::fill(cmndfBuffer_.begin(), cmndfBuffer_.end(), 0.0);

  const std::size_t maxTau = windowSize_ - 1;
  for (std::size_t tau = 1; tau <= maxTau; ++tau) {
    double difference = 0.0;
    for (std::size_t i = 0; i < windowSize_ - tau; ++i) {
      const double delta = static_cast<double>(samples[i]) - static_cast<double>(samples[i + tau]);
      difference += delta * delta;
    }
    differenceBuffer_[tau] = difference;
  }

  cmndfBuffer_[0] = 1.0;
  double cumulative = 0.0;
  for (std::size_t tau = 1; tau <= maxTau; ++tau) {
    cumulative += differenceBuffer_[tau];
    if (cumulative == 0.0) {
      cmndfBuffer_[tau] = 1.0;
    } else {
      cmndfBuffer_[tau] = differenceBuffer_[tau] * static_cast<double>(tau) / cumulative;
    }
  }

  auto estimate = pickPeriod(cmndfBuffer_);
  if (!estimate.isValid) {
    return {};
  }

  const double period = estimate.frequencyHz > 0.0 ? sampleRate_ / estimate.frequencyHz : 0.0;
  const std::size_t tau = static_cast<std::size_t>(std::round(period));
  if (tau == 0 || tau >= cmndfBuffer_.size()) {
    return {};
  }

  const auto tauM1 = tau > 1 ? tau - 1 : tau;
  const auto tauP1 = tau + 1 < cmndfBuffer_.size() ? tau + 1 : tau;
  const double s0 = cmndfBuffer_[tauM1];
  const double s1 = cmndfBuffer_[tau];
  const double s2 = cmndfBuffer_[tauP1];
  const double denominator = (2.0 * s1) - s0 - s2;
  double shift = 0.0;
  if (std::abs(denominator) > 1e-12) {
    shift = 0.5 * (s0 - s2) / denominator;
  }

  const double refinedTau = static_cast<double>(tau) + shift;
  const double frequency = sampleRate_ / refinedTau;
  const double clarity = 1.0 - cmndfBuffer_[tau];

  return PitchEstimate{frequency, clarity, 0.0, true};
}

PitchEstimate PitchYin::pickPeriod(const std::vector<double>& cmndf) {
  std::size_t bestIndex = 0;
  double bestValue = 1.0;
  bool found = false;

  for (std::size_t tau = 2; tau < cmndf.size(); ++tau) {
    const double value = cmndf[tau];
    if (value < threshold_) {
      while (tau + 1 < cmndf.size() && cmndf[tau + 1] < value) {
        ++tau;
      }
      bestIndex = tau;
      bestValue = value;
      found = true;
      break;
    }

    if (!found && value < bestValue) {
      bestValue = value;
      bestIndex = tau;
    }
  }

  if (!found && bestIndex == 0) {
    return {};
  }

  const double frequency = sampleRate_ / static_cast<double>(bestIndex);
  const double clarity = 1.0 - cmndf[bestIndex];
  return PitchEstimate{frequency, clarity, 0.0, true};
}

}  // namespace tuneplay::audio::dsp
