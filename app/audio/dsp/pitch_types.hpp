#pragma once

#include <cstddef>
#include <cstdint>
#include <string>

namespace tuneplay::audio::dsp {

struct PitchEstimate {
  double frequencyHz{0.0};
  double clarity{0.0};
  double cents{0.0};
  bool isValid{false};
};

struct PitchFrame {
  double pitchHz{0.0};
  double cents{0.0};
  double confidence{0.0};
  double rms{0.0};
  double timestampSeconds{0.0};
  double processedTimestampSeconds{0.0};
  std::int32_t midiNote{0};
  std::string noteName;
};

}  // namespace tuneplay::audio::dsp
