#pragma once

#include <array>
#include <cmath>
#include <cstdint>
#include <string>
#include <string_view>

namespace tuneplay::audio::engine {

inline double log2Safe(double value) {
  return std::log(value) / std::log(2.0);
}

inline double frequencyToMidi(double frequency) {
  return 69.0 + 12.0 * log2Safe(frequency / 440.0);
}

inline std::int32_t nearestMidi(double frequency) {
  return static_cast<std::int32_t>(std::lround(frequencyToMidi(frequency)));
}

inline double centsOffset(double frequency, std::int32_t midiNote) {
  const double target = 440.0 * std::pow(2.0, (static_cast<double>(midiNote) - 69.0) / 12.0);
  return 1200.0 * log2Safe(frequency / target);
}

inline std::string_view noteNameForMidi(std::int32_t midiNote) {
  static constexpr std::array<const char*, 12> names = {
      "C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"};
  const auto index = static_cast<std::size_t>((midiNote % 12 + 12) % 12);
  return names[index];
}

inline std::string noteNameWithOctave(std::int32_t midiNote) {
  const auto octave = static_cast<int>((midiNote / 12) - 1);
  return std::string(noteNameForMidi(midiNote)) + std::to_string(octave);
}

}  // namespace tuneplay::audio::engine
