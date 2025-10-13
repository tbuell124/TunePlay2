#include "WavFileReader.hpp"

#include <array>
#include <fstream>
#include <limits>
#include <stdexcept>

namespace tuneplay::tools::harness {
namespace {
struct RiffHeader {
  std::array<char, 4> id;
  std::uint32_t size;
  std::array<char, 4> format;
};

struct ChunkHeader {
  std::array<char, 4> id;
  std::uint32_t size;
};

struct FmtChunkData {
  std::uint16_t audioFormat;
  std::uint16_t numChannels;
  std::uint32_t sampleRate;
  std::uint32_t byteRate;
  std::uint16_t blockAlign;
  std::uint16_t bitsPerSample;
};

bool matches(const std::array<char, 4>& a, const char (&b)[5]) {
  return a[0] == b[0] && a[1] == b[1] && a[2] == b[2] && a[3] == b[3];
}
}  // namespace

WavFile WavFileReader::read(const std::string& path) {
  std::ifstream stream(path, std::ios::binary);
  if (!stream) {
    throw std::runtime_error("Unable to open WAV file: " + path);
  }

  RiffHeader riff{};
  stream.read(reinterpret_cast<char*>(&riff), sizeof(riff));
  if (!stream || !matches(riff.id, "RIFF") || !matches(riff.format, "WAVE")) {
    throw std::runtime_error("File is not a valid RIFF/WAVE container: " + path);
  }

  FmtChunkData fmt{};
  bool foundFmt = false;
  std::vector<std::uint8_t> dataBuffer;

  ChunkHeader chunk{};
  while (stream.read(reinterpret_cast<char*>(&chunk), sizeof(chunk))) {
    if (matches(chunk.id, "fmt ")) {
      if (chunk.size < sizeof(FmtChunkData)) {
        throw std::runtime_error("Unexpected fmt chunk size in: " + path);
      }
      stream.read(reinterpret_cast<char*>(&fmt), sizeof(FmtChunkData));
      // Skip potential extension bytes.
      if (chunk.size > sizeof(FmtChunkData)) {
        stream.seekg(static_cast<std::streamoff>(chunk.size - sizeof(FmtChunkData)), std::ios::cur);
      }
      foundFmt = true;
    } else if (matches(chunk.id, "data")) {
      if (!foundFmt) {
        throw std::runtime_error("fmt chunk must appear before data in: " + path);
      }
      dataBuffer.resize(chunk.size);
      stream.read(reinterpret_cast<char*>(dataBuffer.data()), static_cast<std::streamsize>(dataBuffer.size()));
      break;
    } else {
      // Skip other chunks we do not care about.
      stream.seekg(static_cast<std::streamoff>(chunk.size), std::ios::cur);
    }
  }

  if (!foundFmt) {
    throw std::runtime_error("Missing fmt chunk in: " + path);
  }
  if (dataBuffer.empty()) {
    throw std::runtime_error("Missing data chunk in: " + path);
  }

  if (fmt.audioFormat != 1 || (fmt.bitsPerSample != 16 && fmt.bitsPerSample != 32)) {
    throw std::runtime_error("Only PCM 16/32-bit WAV files are supported: " + path);
  }

  const std::size_t bytesPerSample = fmt.bitsPerSample / 8;
  const std::size_t totalSamples = dataBuffer.size() / bytesPerSample;
  if (fmt.numChannels == 0) {
    throw std::runtime_error("Invalid channel count in: " + path);
  }

  WavFile wav{};
  wav.sampleRate = static_cast<double>(fmt.sampleRate);
  wav.channels = fmt.numChannels;
  wav.samples.resize(totalSamples / fmt.numChannels);

  const auto frames = wav.samples.size();
  if (fmt.bitsPerSample == 16) {
    const auto* samples = reinterpret_cast<const std::int16_t*>(dataBuffer.data());
    for (std::size_t i = 0; i < frames; ++i) {
      double sum = 0.0;
      for (std::uint16_t ch = 0; ch < fmt.numChannels; ++ch) {
        sum += static_cast<double>(samples[i * fmt.numChannels + ch]) / 32768.0;
      }
      wav.samples[i] = static_cast<float>(sum / static_cast<double>(fmt.numChannels));
    }
  } else {
    const auto* samples = reinterpret_cast<const std::int32_t*>(dataBuffer.data());
    const double normaliser = static_cast<double>(std::numeric_limits<std::int32_t>::max());
    for (std::size_t i = 0; i < frames; ++i) {
      double sum = 0.0;
      for (std::uint16_t ch = 0; ch < fmt.numChannels; ++ch) {
        sum += static_cast<double>(samples[i * fmt.numChannels + ch]) / normaliser;
      }
      wav.samples[i] = static_cast<float>(sum / static_cast<double>(fmt.numChannels));
    }
  }

  return wav;
}

}  // namespace tuneplay::tools::harness
