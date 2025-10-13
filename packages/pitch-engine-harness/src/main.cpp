#include <algorithm>
#include <iomanip>
#include <iostream>
#include <optional>
#include <string>
#include <vector>

#include "PitchEngine.hpp"

#include "WavFileReader.hpp"

using tuneplay::audio::dsp::PitchFrame;
using tuneplay::audio::engine::PitchEngine;
using tuneplay::tools::harness::WavFile;
using tuneplay::tools::harness::WavFileReader;

namespace {
struct HarnessConfig {
  std::string inputPath;
  std::optional<std::size_t> windowSize;
  std::optional<std::size_t> hopSize;
  std::optional<double> threshold;
  std::optional<std::size_t> frameLimit;
};

void printUsage(const char* executable) {
  std::cout << "PitchEngine harness\n"
            << "Usage: " << executable
            << " <wav-file> [--window <size>] [--hop <size>] [--threshold <value>] [--limit <frames>]\n"
            << std::endl;
}

std::optional<HarnessConfig> parseArgs(int argc, char** argv) {
  if (argc < 2) {
    return std::nullopt;
  }

  HarnessConfig config{};
  config.inputPath = argv[1];

  for (int i = 2; i < argc; ++i) {
    const std::string arg = argv[i];
    const auto requireValue = [&](const std::string& name) -> std::optional<std::string> {
      if (i + 1 >= argc) {
        std::cerr << "Missing value for " << name << std::endl;
        return std::nullopt;
      }
      return std::string(argv[++i]);
    };

    if (arg == "--window") {
      auto value = requireValue(arg);
      if (!value) {
        return std::nullopt;
      }
      config.windowSize = static_cast<std::size_t>(std::stoul(*value));
    } else if (arg == "--hop") {
      auto value = requireValue(arg);
      if (!value) {
        return std::nullopt;
      }
      config.hopSize = static_cast<std::size_t>(std::stoul(*value));
    } else if (arg == "--threshold") {
      auto value = requireValue(arg);
      if (!value) {
        return std::nullopt;
      }
      config.threshold = std::stod(*value);
    } else if (arg == "--limit") {
      auto value = requireValue(arg);
      if (!value) {
        return std::nullopt;
      }
      config.frameLimit = static_cast<std::size_t>(std::stoul(*value));
    } else if (arg == "--help" || arg == "-h") {
      printUsage(argv[0]);
      return std::nullopt;
    } else {
      std::cerr << "Unknown argument: " << arg << std::endl;
      return std::nullopt;
    }
  }

  return config;
}

void feedBuffer(PitchEngine& engine, const std::vector<float>& buffer, double sampleRate) {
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

std::vector<PitchFrame> collectFrames(PitchEngine& engine, std::optional<std::size_t> limit) {
  std::vector<PitchFrame> frames;
  PitchFrame frame{};
  while (engine.popFrame(frame)) {
    frames.push_back(frame);
    if (limit && frames.size() >= *limit) {
      break;
    }
  }
  return frames;
}

void renderFrames(const std::vector<PitchFrame>& frames) {
  std::cout << std::left << std::setw(12) << "Timestamp" << std::setw(12) << "Pitch(Hz)"
            << std::setw(10) << "Cents" << std::setw(10) << "Note" << std::setw(12)
            << "Confidence" << std::setw(10) << "RMS(dB)" << '\n';
  std::cout << std::string(66, '-') << '\n';

  for (const auto& frame : frames) {
    std::cout << std::fixed << std::setprecision(3) << std::setw(12) << frame.timestampSeconds
              << std::setw(12) << frame.pitchHz << std::setw(10) << frame.cents << std::setw(10)
              << frame.noteName << std::setw(12) << frame.confidence << std::setw(10) << frame.rms
              << '\n';
  }
}

}  // namespace

int main(int argc, char** argv) {
  const auto config = parseArgs(argc, argv);
  if (!config) {
    if (argc < 2) {
      printUsage(argv[0]);
    }
    return config ? 0 : 1;
  }

  try {
    const WavFile wav = WavFileReader::read(config->inputPath);

    PitchEngine::Configuration engineConfig{};
    engineConfig.sampleRate = wav.sampleRate;
    if (config->windowSize) {
      engineConfig.windowSize = *config->windowSize;
    }
    if (config->hopSize) {
      engineConfig.hopSize = *config->hopSize;
    }
    if (config->threshold) {
      engineConfig.confidenceThreshold = *config->threshold;
    }
    if (engineConfig.hopSize == 0 || engineConfig.hopSize > engineConfig.windowSize) {
      std::cerr << "Invalid hop size. It must be > 0 and <= window size." << std::endl;
      return 1;
    }

    PitchEngine engine(engineConfig);
    feedBuffer(engine, wav.samples, wav.sampleRate);
    const auto frames = collectFrames(engine, config->frameLimit);

    if (frames.empty()) {
      std::cout << "No frames detected." << std::endl;
    } else {
      renderFrames(frames);
    }
  } catch (const std::exception& ex) {
    std::cerr << "Error: " << ex.what() << std::endl;
    return 1;
  }

  return 0;
}
