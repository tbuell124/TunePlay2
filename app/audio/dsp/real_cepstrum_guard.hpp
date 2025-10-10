#pragma once

#include <complex>
#include <span>
#include <vector>

namespace tuneplay::audio::dsp {

// Provides a lightweight octave guard using the real cepstrum.
class RealCepstrumGuard {
 public:
  RealCepstrumGuard(double sampleRate, std::size_t windowSize);

  void configure(double sampleRate, std::size_t windowSize);

  struct Result {
    bool keepOriginal{true};
    double candidateFrequencyHz{0.0};
  };

  [[nodiscard]] Result evaluate(std::span<const float> samples, double frequencyHz);

 private:
  void ensureCapacity();
  [[nodiscard]] double cepstrumPeakAt(double index) const;

  double sampleRate_;
  std::size_t windowSize_;
  std::size_t fftSize_;

  std::vector<std::complex<double>> fftBuffer_;
  std::vector<std::complex<double>> cepstrumSpectrum_;
  std::vector<double> cepstrum_;
};

}  // namespace tuneplay::audio::dsp
