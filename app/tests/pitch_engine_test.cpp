#include <cmath>
#include <iostream>
#include <limits>
#include <random>
#include <vector>

#include "../audio/engine/PitchEngine.hpp"

using tuneplay::audio::dsp::PitchFrame;
using tuneplay::audio::engine::PitchEngine;

namespace {

std::vector<float> generateSine(double frequency, double durationSeconds, double sampleRate) {
  const std::size_t totalSamples = static_cast<std::size_t>(durationSeconds * sampleRate);
  std::vector<float> buffer(totalSamples);
  const double twoPiF = 2.0 * M_PI * frequency;
  for (std::size_t i = 0; i < totalSamples; ++i) {
    buffer[i] = static_cast<float>(std::sin(twoPiF * static_cast<double>(i) / sampleRate));
  }
  return buffer;
}

std::vector<float> addNoise(const std::vector<float>& input, double snrDb) {
  std::vector<float> noisy(input.begin(), input.end());
  std::mt19937 rng(42);
  std::normal_distribution<float> dist(0.0f, 1.0f);
  double signalPower = 0.0;
  for (const auto sample : input) {
    signalPower += sample * sample;
  }
  signalPower /= static_cast<double>(input.size());
  const double snrLinear = std::pow(10.0, snrDb / 10.0);
  const double noisePower = signalPower / snrLinear;
  const double noiseStdDev = std::sqrt(noisePower);
  for (auto& sample : noisy) {
    sample += static_cast<float>(dist(rng) * noiseStdDev);
  }
  return noisy;
}

void feedBuffer(PitchEngine& engine, const std::vector<float>& buffer, double sampleRate) {
  const std::size_t hop = engine.configuration().hopSize;
  std::size_t offset = 0;
  double timestamp = 0.0;
  while (offset < buffer.size()) {
    const std::size_t chunk = std::min<std::size_t>(hop, buffer.size() - offset);
    engine.process(buffer.data() + offset, chunk, timestamp);
    offset += chunk;
    timestamp += static_cast<double>(chunk) / sampleRate;
  }
}

double computeRmsCentsError(std::vector<PitchFrame> frames, double targetFrequency) {
  if (frames.empty()) {
    return std::numeric_limits<double>::infinity();
  }
  double sumSquares = 0.0;
  for (const auto& frame : frames) {
    const double cents = frame.cents;
    sumSquares += cents * cents;
  }
  const double mean = sumSquares / static_cast<double>(frames.size());
  return std::sqrt(mean);
}

}  // namespace

int main() {
  PitchEngine::Configuration config;
  config.sampleRate = 48000.0;
  config.windowSize = 2048;
  config.hopSize = 256;
  config.confidenceThreshold = 0.6;
  PitchEngine engine(config);

  const std::vector<double> testFrequencies = {82.41, 110.0, 146.83, 196.0};
  bool success = true;

  for (const auto frequency : testFrequencies) {
    auto sine = generateSine(frequency, 1.0, config.sampleRate);
    auto noisy = addNoise(sine, 30.0);
    engine.reset();
    feedBuffer(engine, noisy, config.sampleRate);

    std::vector<PitchFrame> frames;
    PitchFrame frame{};
    while (engine.popFrame(frame)) {
      frames.push_back(frame);
    }

    const double rmsCents = computeRmsCentsError(frames, frequency);
    std::cout << "Frequency " << frequency << " Hz RMS cents error: " << rmsCents << std::endl;
    if (rmsCents > 2.0) {
      success = false;
    }
  }

  if (!success) {
    std::cerr << "Pitch detector RMS cents error exceeded threshold" << std::endl;
    return 1;
  }

  std::cout << "All pitch tests passed" << std::endl;
  return 0;
}
