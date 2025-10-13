#pragma once

#include <cstddef>
#include <vector>

#include "PitchEngine.hpp"

namespace tuneplay::tools::harness::tests {

std::vector<float> generateSine(double frequency, double durationSeconds, double sampleRate);
std::vector<float> generateSilence(double durationSeconds, double sampleRate);
std::vector<float> generateWhiteNoise(double durationSeconds, double sampleRate, double amplitude = 1.0);
std::vector<float> addNoise(const std::vector<float>& input, double snrDb);

void feedBuffer(tuneplay::audio::engine::PitchEngine& engine,
                const std::vector<float>& buffer,
                double sampleRate);
std::vector<tuneplay::audio::dsp::PitchFrame> drainFrames(tuneplay::audio::engine::PitchEngine& engine);

}  // namespace tuneplay::tools::harness::tests
