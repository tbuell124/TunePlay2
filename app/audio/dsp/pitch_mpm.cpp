#include "pitch_mpm.hpp"

#include <algorithm>
#include <cmath>

namespace tuneplay::audio::dsp {

PitchMpm::PitchMpm(double sampleRate, std::size_t windowSize)
    : PitchDetector(sampleRate, windowSize), nsdfBuffer_(windowSize, 0.0) {}

PitchEstimate PitchMpm::detect(std::span<const float> samples) {
  const auto size = samples.size();
  if (size < windowSize_) {
    return {};
  }

  std::fill(nsdfBuffer_.begin(), nsdfBuffer_.end(), 0.0);
  const std::size_t maxTau = windowSize_ - 1;

  for (std::size_t tau = 0; tau <= maxTau; ++tau) {
    double acf = 0.0;
    double norm = 0.0;
    const std::size_t limit = size - tau;
    for (std::size_t i = 0; i < limit; ++i) {
      const auto x = static_cast<double>(samples[i]);
      const auto y = static_cast<double>(samples[i + tau]);
      acf += x * y;
      norm += x * x + y * y;
    }
    if (norm == 0.0) {
      nsdfBuffer_[tau] = 0.0;
    } else {
      nsdfBuffer_[tau] = (2.0 * acf) / norm;
    }
  }

  auto peak = pickPeak(nsdfBuffer_);
  if (!peak.isValid) {
    return {};
  }

  const double period = peak.frequencyHz > 0.0 ? sampleRate_ / peak.frequencyHz : 0.0;
  if (period <= 0.0) {
    return {};
  }

  const std::size_t tau = static_cast<std::size_t>(std::round(period));
  if (tau == 0 || tau >= size) {
    return {};
  }

  // Quadratic interpolation for refined frequency estimate
  const auto tauM1 = tau > 0 ? tau - 1 : tau;
  const auto tauP1 = tau + 1 < nsdfBuffer_.size() ? tau + 1 : tau;
  const double s0 = nsdfBuffer_[tauM1];
  const double s1 = nsdfBuffer_[tau];
  const double s2 = nsdfBuffer_[tauP1];
  const double denominator = (2.0 * s1) - s0 - s2;
  double shift = 0.0;
  if (std::abs(denominator) > 1e-12) {
    shift = 0.5 * (s0 - s2) / denominator;
  }
  const double refinedTau = static_cast<double>(tau) + shift;
  const double frequency = sampleRate_ / refinedTau;

  return PitchEstimate{frequency, peak.clarity, 0.0, true};
}

PitchEstimate PitchMpm::pickPeak(const std::vector<double>& nsdf) {
  double maxClarity = 0.0;
  std::size_t bestIndex = 0;
  bool found = false;

  for (std::size_t i = 1; i + 1 < nsdf.size(); ++i) {
    const double current = nsdf[i];
    if (current > nsdf[i - 1] && current >= nsdf[i + 1] && current > 0.0) {
      if (current > maxClarity) {
        maxClarity = current;
        bestIndex = i;
        found = true;
      }
    }
  }

  if (!found) {
    return {};
  }

  const double frequency = sampleRate_ / static_cast<double>(bestIndex);
  return PitchEstimate{frequency, maxClarity, 0.0, true};
}

}  // namespace tuneplay::audio::dsp
