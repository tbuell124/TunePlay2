#include "real_cepstrum_guard.hpp"

#include <algorithm>
#include <cmath>
#include <numbers>

namespace tuneplay::audio::dsp {

namespace {
constexpr double kMagnitudeFloor = 1e-12;
constexpr double kEnergyGuardFactor = 1.15;
constexpr double kMinPitchHz = 40.0;
constexpr double kMaxPitchHz = 1600.0;

std::size_t nextPowerOfTwo(std::size_t value) {
  if (value == 0) {
    return 1;
  }
  --value;
  value |= value >> 1U;
  value |= value >> 2U;
  value |= value >> 4U;
  value |= value >> 8U;
  value |= value >> 16U;
  if constexpr (sizeof(std::size_t) > 4) {
    value |= value >> 32U;
  }
  return value + 1;
}

std::size_t bitReverse(std::size_t index, unsigned int bits) {
  std::size_t reversed = 0;
  for (unsigned int i = 0; i < bits; ++i) {
    reversed = (reversed << 1U) | ((index >> i) & 1U);
  }
  return reversed;
}

void fft(std::vector<std::complex<double>>& buffer, bool inverse) {
  const std::size_t size = buffer.size();
  const unsigned int bits = static_cast<unsigned int>(std::log2(size));

  for (std::size_t i = 0; i < size; ++i) {
    const std::size_t j = bitReverse(i, bits);
    if (j > i) {
      std::swap(buffer[i], buffer[j]);
    }
  }

  for (std::size_t len = 2; len <= size; len <<= 1U) {
    const double angle = 2.0 * std::numbers::pi / static_cast<double>(len);
    const std::complex<double> wlen(std::cos(angle), (inverse ? 1.0 : -1.0) * std::sin(angle));
    for (std::size_t i = 0; i < size; i += len) {
      std::complex<double> w(1.0, 0.0);
      for (std::size_t j = 0; j < len / 2; ++j) {
        const auto u = buffer[i + j];
        const auto v = buffer[i + j + len / 2] * w;
        buffer[i + j] = u + v;
        buffer[i + j + len / 2] = u - v;
        w *= wlen;
      }
    }
  }

  if (inverse) {
    const double invSize = 1.0 / static_cast<double>(size);
    for (auto& value : buffer) {
      value *= invSize;
    }
  }
}

}  // namespace

RealCepstrumGuard::RealCepstrumGuard(double sampleRate, std::size_t windowSize)
    : sampleRate_(sampleRate), windowSize_(windowSize), fftSize_(nextPowerOfTwo(windowSize)) {
  ensureCapacity();
}

void RealCepstrumGuard::configure(double sampleRate, std::size_t windowSize) {
  sampleRate_ = sampleRate;
  windowSize_ = windowSize;
  fftSize_ = nextPowerOfTwo(windowSize);
  ensureCapacity();
}

void RealCepstrumGuard::ensureCapacity() {
  fftBuffer_.assign(fftSize_, std::complex<double>(0.0, 0.0));
  cepstrumSpectrum_.assign(fftSize_, std::complex<double>(0.0, 0.0));
  cepstrum_.assign(fftSize_, 0.0);
}

RealCepstrumGuard::Result RealCepstrumGuard::evaluate(std::span<const float> samples,
                                                      double frequencyHz) {
  if (samples.empty() || frequencyHz <= 0.0) {
    return {};
  }

  const double period = sampleRate_ / frequencyHz;
  if (period < 1.0 || period >= static_cast<double>(fftSize_)) {
    return {};
  }

  std::fill(fftBuffer_.begin(), fftBuffer_.end(), std::complex<double>(0.0, 0.0));
  for (std::size_t i = 0; i < samples.size(); ++i) {
    fftBuffer_[i] = std::complex<double>(static_cast<double>(samples[i]), 0.0);
  }

  fft(fftBuffer_, false);

  for (std::size_t i = 0; i < fftSize_; ++i) {
    const double magnitude = std::abs(fftBuffer_[i]);
    const double logMagnitude = std::log(std::max(magnitude, kMagnitudeFloor));
    cepstrumSpectrum_[i] = std::complex<double>(logMagnitude, 0.0);
  }

  fft(cepstrumSpectrum_, true);

  for (std::size_t i = 0; i < fftSize_; ++i) {
    cepstrum_[i] = cepstrumSpectrum_[i].real();
  }

  const double fundamentalPeak = cepstrumPeakAt(period);
  if (fundamentalPeak <= 0.0) {
    return {};
  }

  const double lowerPeriod = period * 2.0;
  const double higherPeriod = period * 0.5;

  Result result{};
  result.keepOriginal = true;
  result.candidateFrequencyHz = frequencyHz;

  if (lowerPeriod < static_cast<double>(fftSize_)) {
    const double lowerPeak = cepstrumPeakAt(lowerPeriod);
    if (lowerPeak > fundamentalPeak * kEnergyGuardFactor) {
      const double candidate = frequencyHz * 0.5;
      if (candidate >= kMinPitchHz) {
        result.keepOriginal = false;
        result.candidateFrequencyHz = candidate;
        return result;
      }
    }
  }

  if (higherPeriod >= 1.0) {
    const double higherPeak = cepstrumPeakAt(higherPeriod);
    if (higherPeak > fundamentalPeak * kEnergyGuardFactor) {
      const double candidate = frequencyHz * 2.0;
      if (candidate <= kMaxPitchHz) {
        result.keepOriginal = false;
        result.candidateFrequencyHz = candidate;
      }
    }
  }

  return result;
}

double RealCepstrumGuard::cepstrumPeakAt(double index) const {
  if (index < 0.0) {
    return 0.0;
  }
  const std::size_t center = static_cast<std::size_t>(std::clamp(index, 0.0, static_cast<double>(fftSize_ - 1)));
  const std::size_t windowRadius = 2;
  double peak = 0.0;
  const std::size_t start = center > windowRadius ? center - windowRadius : 0;
  const std::size_t end = std::min(center + windowRadius, fftSize_ - 1);
  for (std::size_t i = start; i <= end; ++i) {
    peak = std::max(peak, cepstrum_[i]);
  }
  return peak;
}

}  // namespace tuneplay::audio::dsp
