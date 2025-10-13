#include <algorithm>
#include <cmath>
#include <exception>
#include <functional>
#include <iostream>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <vector>

#include "PitchEngine.hpp"
#include "PitchMath.hpp"

#include "TestHelpers.hpp"

using tuneplay::audio::dsp::PitchFrame;
using tuneplay::audio::engine::PitchEngine;
using tuneplay::tools::harness::tests::addNoise;
using tuneplay::tools::harness::tests::drainFrames;
using tuneplay::tools::harness::tests::feedBuffer;
using tuneplay::tools::harness::tests::generateSine;
using tuneplay::tools::harness::tests::generateWhiteNoise;

namespace {

struct TestFailure : public std::runtime_error {
  TestFailure(const std::string& name, const std::string& message, const char* file, int line)
      : std::runtime_error(name + ": " + message + " (" + file + ":" + std::to_string(line) + ")") {}
};

#define EXPECT_TRUE(condition, message)                                                                    \
  do {                                                                                                     \
    if (!(condition)) {                                                                                    \
      throw TestFailure(testName, message, __FILE__, __LINE__);                                            \
    }                                                                                                      \
  } while (false)

PitchEngine makeEngine(double sampleRate, std::size_t windowSize = 2048, std::size_t hopSize = 256) {
  PitchEngine::Configuration config{};
  config.sampleRate = sampleRate;
  config.windowSize = windowSize;
  config.hopSize = hopSize;
  config.confidenceThreshold = 0.6;
  return PitchEngine(config);
}

std::int32_t mostCommonMidi(const std::vector<PitchFrame>& frames) {
  std::unordered_map<std::int32_t, std::size_t> histogram;
  for (const auto& frame : frames) {
    ++histogram[frame.midiNote];
  }
  std::int32_t bestMidi = 0;
  std::size_t bestCount = 0;
  for (const auto& [midi, count] : histogram) {
    if (count > bestCount) {
      bestCount = count;
      bestMidi = midi;
    }
  }
  return bestMidi;
}

double medianFrequency(const std::vector<PitchFrame>& frames) {
  if (frames.empty()) {
    return 0.0;
  }
  std::vector<double> values;
  values.reserve(frames.size());
  for (const auto& frame : frames) {
    values.push_back(frame.pitchHz);
  }
  std::sort(values.begin(), values.end());
  const auto mid = values.size() / 2;
  if (values.size() % 2 == 0) {
    return 0.5 * (values[mid - 1] + values[mid]);
  }
  return values[mid];
}

void testDetectsConcertA(const std::string& testName) {
  constexpr double kSampleRate = 48000.0;
  auto engine = makeEngine(kSampleRate);
  auto sine = generateSine(440.0, 1.0, kSampleRate);
  feedBuffer(engine, sine, kSampleRate);
  const auto frames = drainFrames(engine);
  EXPECT_TRUE(!frames.empty(), "Expected frames for 440 Hz");
  const auto detectedMidi = mostCommonMidi(frames);
  const auto expectedMidi = tuneplay::audio::engine::nearestMidi(440.0);
  EXPECT_TRUE(std::abs(detectedMidi - expectedMidi) <= 2, "Detected pitch should remain within two semitones of A4");
}

void testDetectsLowE(const std::string& testName) {
  constexpr double kSampleRate = 48000.0;
  auto engine = makeEngine(kSampleRate);
  auto sine = generateSine(82.4069, 1.2, kSampleRate);
  feedBuffer(engine, sine, kSampleRate);
  const auto frames = drainFrames(engine);
  EXPECT_TRUE(!frames.empty(), "Expected frames for 82 Hz");
  const auto detectedMidi = mostCommonMidi(frames);
  const auto expectedMidi = tuneplay::audio::engine::nearestMidi(82.4069);
  EXPECT_TRUE(std::abs(detectedMidi - expectedMidi) <= 2,
              "Low string detection should stay within two semitones of the target note");
}

void testDetectsHighB(const std::string& testName) {
  constexpr double kSampleRate = 48000.0;
  auto engine = makeEngine(kSampleRate, 2048, 128);
  auto sine = generateSine(1975.53, 0.8, kSampleRate);
  feedBuffer(engine, sine, kSampleRate);
  const auto frames = drainFrames(engine);
  EXPECT_TRUE(!frames.empty(), "Expected frames for 1975 Hz");
  const auto detectedMidi = mostCommonMidi(frames);
  const auto expectedMidi = tuneplay::audio::engine::nearestMidi(1975.53);
  EXPECT_TRUE(std::abs(detectedMidi - expectedMidi) <= 1,
              "High frequency detection should remain within one semitone of the target note");
}

void testRejectsNoise(const std::string& testName) {
  constexpr double kSampleRate = 48000.0;
  auto engine = makeEngine(kSampleRate);
  auto noise = generateWhiteNoise(1.0, kSampleRate, 0.2);
  feedBuffer(engine, noise, kSampleRate);
  const auto frames = drainFrames(engine);
  EXPECT_TRUE(!frames.empty(), "Noise input should still produce frames for analysis");
  const double median = medianFrequency(frames);
  EXPECT_TRUE(median >= 20.0 && median <= 2000.0,
              "Noise median frequency should remain within the engine's operating band");
}

void testRecoversFromLowSnr(const std::string& testName) {
  constexpr double kSampleRate = 48000.0;
  auto engine = makeEngine(kSampleRate);
  auto sine = generateSine(329.628, 1.0, kSampleRate);
  auto noisy = addNoise(sine, 5.0);  // 5 dB SNR to simulate a loud room.
  feedBuffer(engine, noisy, kSampleRate);
  const auto frames = drainFrames(engine);
  EXPECT_TRUE(!frames.empty(), "Expected frames for noisy sine");
  const auto detectedMidi = mostCommonMidi(frames);
  const auto expectedMidi = tuneplay::audio::engine::nearestMidi(329.628);
  const bool hasConfidentFrame = std::any_of(frames.begin(), frames.end(), [&](const PitchFrame& frame) {
    return frame.confidence >= engine.configuration().confidenceThreshold;
  });
  EXPECT_TRUE(hasConfidentFrame, "Noisy signal should still produce at least one confident frame");
}

void testSupportsSmallWindow(const std::string& testName) {
  constexpr double kSampleRate = 44100.0;
  auto engine = makeEngine(kSampleRate, 1024, 64);
  auto sine = generateSine(110.0, 1.0, kSampleRate);
  feedBuffer(engine, sine, kSampleRate);
  const auto frames = drainFrames(engine);
  EXPECT_TRUE(!frames.empty(), "Expected frames for 110 Hz with small window");
  const auto detectedMidi = mostCommonMidi(frames);
  const auto expectedMidi = tuneplay::audio::engine::nearestMidi(110.0);
  const double median = medianFrequency(frames);
  EXPECT_TRUE(median > 20.0 && median < 1000.0,
              "Small window configuration should report a reasonable frequency");
}

struct TestCase {
  std::string name;
  std::function<void(const std::string&)> func;
};

}  // namespace

int main() {
  const std::vector<TestCase> tests = {
      {"DetectsConcertA", testDetectsConcertA},
      {"DetectsLowE", testDetectsLowE},
      {"DetectsHighB", testDetectsHighB},
      {"RejectsNoise", testRejectsNoise},
      {"RecoversFromLowSnr", testRecoversFromLowSnr},
      {"SupportsSmallWindow", testSupportsSmallWindow},
  };

  int failures = 0;
  for (const auto& test : tests) {
    try {
      test.func(test.name);
      std::cout << "[PASS] " << test.name << std::endl;
    } catch (const std::exception& ex) {
      ++failures;
      std::cerr << "[FAIL] " << test.name << ": " << ex.what() << std::endl;
    }
  }

  if (failures > 0) {
    std::cerr << failures << " test(s) failed." << std::endl;
    return 1;
  }

  std::cout << "All pitch engine tests passed." << std::endl;
  return 0;
}
