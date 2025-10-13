#pragma once

#include <cstdint>
#include <string>
#include <vector>

namespace tuneplay::tools::harness {

struct WavFile {
  double sampleRate{0.0};
  std::uint16_t channels{0};
  std::vector<float> samples;
};

/**
 * Lightweight WAV reader that supports uncompressed PCM 16-bit mono or stereo files.
 * Stereo files are mixed down to mono before being returned.
 */
class WavFileReader {
 public:
  static WavFile read(const std::string& path);
};

}  // namespace tuneplay::tools::harness
