#include "TestHelpers.hpp"

#include <algorithm>
#include <cmath>
#include <limits>
#include <numbers>
#include <random>

namespace tuneplay::tools::harness::tests {

std::vector<float> generateSine(double frequency, double durationSeconds, double sampleRate) {
  const std::size_t totalSamples = static_cast<std::size_t>(durationSeconds * sampleRate);
  std::vector<float> buffer(totalSamples);
  const double twoPiF = 2.0 * std::numbers::pi * frequency;
  for (std::size_t i = 0; i < totalSamples; ++i) {
    buffer[i] = static_cast<float>(std::sin(twoPiF * static_cast<double>(i) / sampleRate));
  }
  return buffer;
}

std::vector<float> generateSilence(double durationSeconds, double sampleRate) {
  const std::size_t totalSamples = static_cast<std::size_t>(durationSeconds * sampleRate);
  return std::vector<float>(totalSamples, 0.0f);
}

std::vector<float> generateWhiteNoise(double durationSeconds, double sampleRate, double amplitude) {
  const std::size_t totalSamples = static_cast<std::size_t>(durationSeconds * sampleRate);
  std::vector<float> buffer(totalSamples);
  std::mt19937 rng(1337);
  std::uniform_real_distribution<double> dist(-amplitude, amplitude);
  for (auto& sample : buffer) {
    sample = static_cast<float>(dist(rng));
  }
  return buffer;
}

std::vector<float> addNoise(const std::vector<float>& input, double snrDb) {
  std::vector<float> noisy(input.begin(), input.end());
  std::mt19937 rng(4242);
  std::normal_distribution<double> dist(0.0, 1.0);
  double signalPower = 0.0;
  for (const auto sample : input) {
    signalPower += static_cast<double>(sample) * static_cast<double>(sample);
  }
  signalPower /= static_cast<double>(std::max<std::size_t>(1, input.size()));
  const double snrLinear = std::pow(10.0, snrDb / 10.0);
  const double noisePower = signalPower / std::max(snrLinear, std::numeric_limits<double>::min());
  const double noiseStdDev = std::sqrt(noisePower);
  for (auto& sample : noisy) {
    sample += static_cast<float>(dist(rng) * noiseStdDev);
  }
  return noisy;
}

void feedBuffer(tuneplay::audio::engine::PitchEngine& engine,
                const std::vector<float>& buffer,
                double sampleRate) {
  const auto hop = engine.configuration().hopSize;
  std::size_t offset = 0;
  double timestamp = 0.0;
  while (offset < buffer.size()) {
    const auto chunk = std::min<std::size_t>(hop, buffer.size() - offset);
    engine.process(buffer.data() + offset, chunk, timestamp);
    offset += chunk;
    timestamp += static_cast<double>(chunk) / sampleRate;
  }
}

std::vector<tuneplay::audio::dsp::PitchFrame> drainFrames(tuneplay::audio::engine::PitchEngine& engine) {
  std::vector<tuneplay::audio::dsp::PitchFrame> frames;
  tuneplay::audio::dsp::PitchFrame frame{};
  while (engine.popFrame(frame)) {
    frames.push_back(frame);
  }
  return frames;
}

}  // namespace tuneplay::tools::harness::tests
