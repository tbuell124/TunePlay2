#include "PitchEngine.hpp"

#include <algorithm>
#include <cmath>
#include <numeric>

#include "MonotonicClock.hpp"

namespace tuneplay::audio::engine {

namespace {
constexpr std::size_t kRingCapacity = 1024;
constexpr double kSilenceThreshold = -60.0;  // dBFS
constexpr double kNoiseFloor = 1e-12;
constexpr double kPi = 3.141592653589793238462643383279502884;

double computeRmsDb(const float* data, std::size_t length) {
  double sum = 0.0;
  for (std::size_t i = 0; i < length; ++i) {
    sum += static_cast<double>(data[i]) * static_cast<double>(data[i]);
  }
  const double mean = sum / static_cast<double>(length);
  const double rms = std::sqrt(std::max(mean, kNoiseFloor));
  return 20.0 * std::log10(rms);
}

}  // namespace

PitchEngine::PitchEngine(const Configuration& configuration)
    : configuration_(configuration),
      yin_(std::make_unique<dsp::PitchYin>(configuration.sampleRate, configuration.windowSize)),
      mpm_(std::make_unique<dsp::PitchMpm>(configuration.sampleRate, configuration.windowSize)),
#ifndef TUNEPLAY_PITCH_ENGINE_HARNESS
      cepstrumGuard_(
          std::make_unique<dsp::RealCepstrumGuard>(configuration.sampleRate, configuration.windowSize)),
#else
      cepstrumGuard_(nullptr),
#endif
      windowBuffer_(configuration.windowSize, 0.0f),
      hannWindow_(configuration.windowSize, 0.0f),
      accumulationBuffer_(configuration.windowSize, 0.0f),
      ringBuffer_(kRingCapacity) {
  updateDetectors();
}

void PitchEngine::updateDetectors() {
  yin_ = std::make_unique<dsp::PitchYin>(configuration_.sampleRate, configuration_.windowSize);
  mpm_ = std::make_unique<dsp::PitchMpm>(configuration_.sampleRate, configuration_.windowSize);
#ifndef TUNEPLAY_PITCH_ENGINE_HARNESS
  if (cepstrumGuard_) {
    cepstrumGuard_->configure(configuration_.sampleRate, configuration_.windowSize);
  } else {
    cepstrumGuard_ =
        std::make_unique<dsp::RealCepstrumGuard>(configuration_.sampleRate, configuration_.windowSize);
  }
#else
  cepstrumGuard_.reset();
#endif
  windowBuffer_.assign(configuration_.windowSize, 0.0f);
  hannWindow_.resize(configuration_.windowSize);
  if (configuration_.windowSize < 2) {
    std::fill(hannWindow_.begin(), hannWindow_.end(), 1.0f);
  } else {
    for (std::size_t n = 0; n < configuration_.windowSize; ++n) {
      const double phase = (2.0 * kPi * static_cast<double>(n)) /
                           static_cast<double>(configuration_.windowSize - 1);
      hannWindow_[n] = static_cast<float>(0.5 * (1.0 - std::cos(phase)));
    }
  }
  accumulationBuffer_.assign(configuration_.windowSize, 0.0f);
  accumulated_ = 0;
}

void PitchEngine::reset() {
  ringBuffer_.clear();
  resetRequested_.store(true, std::memory_order_release);
}

PitchEngine::Configuration PitchEngine::configuration() const {
  std::lock_guard<std::mutex> lock(configurationMutex_);
  if (hasPendingConfiguration_) {
    return pendingConfiguration_;
  }
  return configuration_;
}

void PitchEngine::applyConfiguration(const Configuration& configuration) {
  {
    std::lock_guard<std::mutex> lock(configurationMutex_);
    pendingConfiguration_ = configuration;
    hasPendingConfiguration_ = true;
  }
  configurationDirty_.store(true, std::memory_order_release);
}

void PitchEngine::process(const float* data, std::size_t frameCount, double timestampSeconds) {
  if (configurationDirty_.load(std::memory_order_acquire)) {
    Configuration pending{};
    bool shouldApplyPending = false;
    {
      std::lock_guard<std::mutex> lock(configurationMutex_);
      if (hasPendingConfiguration_) {
        configuration_ = pendingConfiguration_;
        pending = pendingConfiguration_;
        hasPendingConfiguration_ = false;
        shouldApplyPending = true;
      }
      configurationDirty_.store(false, std::memory_order_release);
    }

    if (shouldApplyPending) {
      updateDetectors();
    }
  }

  if (resetRequested_.exchange(false, std::memory_order_acq_rel)) {
    accumulated_ = 0;
    std::fill(accumulationBuffer_.begin(), accumulationBuffer_.end(), 0.0f);
  }

  if (accumulated_ + frameCount > accumulationBuffer_.size()) {
    accumulationBuffer_.resize(accumulated_ + frameCount);
  }

  std::copy_n(data, frameCount, accumulationBuffer_.data() + accumulated_);
  accumulated_ += frameCount;

  const auto hop = configuration_.hopSize;
  while (accumulated_ >= configuration_.windowSize) {
    std::copy_n(accumulationBuffer_.data(), configuration_.windowSize, windowBuffer_.begin());

    applyWindow(windowBuffer_);

    const auto rmsDb = computeRmsDb(windowBuffer_.data(), configuration_.windowSize);
    if (rmsDb > kSilenceThreshold) {
      auto yinEstimate = yin_->detect(windowBuffer_);
      dsp::PitchEstimate chosenEstimate = yinEstimate;

      if (!yinEstimate.isValid || yinEstimate.clarity < configuration_.confidenceThreshold) {
        auto mpmEstimate = mpm_->detect(windowBuffer_);
        if (mpmEstimate.isValid && mpmEstimate.clarity > yinEstimate.clarity) {
          chosenEstimate = mpmEstimate;
        }
      }

      if (chosenEstimate.isValid && chosenEstimate.frequencyHz > 0.0) {
        if (cepstrumGuard_) {
          auto guardResult = cepstrumGuard_->evaluate(windowBuffer_, chosenEstimate.frequencyHz);
          if (!guardResult.keepOriginal) {
            if (guardResult.candidateFrequencyHz > 0.0) {
              chosenEstimate.frequencyHz = guardResult.candidateFrequencyHz;
              chosenEstimate.clarity = std::min(chosenEstimate.clarity, configuration_.confidenceThreshold);
            } else {
              chosenEstimate.isValid = false;
            }
          }
        }

        if (chosenEstimate.isValid && chosenEstimate.frequencyHz > 0.0) {
          const auto frame = buildFrame(chosenEstimate, rmsDb, timestampSeconds);
          ringBuffer_.push(frame);
        }
      }
    }

    std::move(accumulationBuffer_.begin() + hop,
              accumulationBuffer_.begin() + accumulated_,
              accumulationBuffer_.begin());
    accumulated_ -= hop;
    lastTimestamp_ = timestampSeconds;
  }
}

bool PitchEngine::popFrame(dsp::PitchFrame& frame) {
  auto value = ringBuffer_.pop();
  if (!value.has_value()) {
    return false;
  }
  frame = value.value();
  return true;
}

dsp::PitchFrame PitchEngine::buildFrame(const dsp::PitchEstimate& estimate,
                                        double rmsDb,
                                        double timestamp) const {
  const auto midi = nearestMidi(estimate.frequencyHz);
  const auto cents = centsOffset(estimate.frequencyHz, midi);
  dsp::PitchFrame frame{};
  frame.pitchHz = estimate.frequencyHz;
  frame.cents = cents;
  frame.confidence = estimate.clarity;
  frame.rms = rmsDb;
  frame.timestampSeconds = timestamp;
  frame.processedTimestampSeconds = engine::monotonicSeconds();
  frame.midiNote = midi;
  frame.noteName = noteNameWithOctave(midi);
  return frame;
}

void PitchEngine::applyWindow(std::vector<float>& buffer) const {
#ifdef TUNEPLAY_PITCH_ENGINE_HARNESS
  (void)buffer;
  return;
#endif
  const auto limit = std::min(buffer.size(), hannWindow_.size());
  for (std::size_t i = 0; i < limit; ++i) {
    buffer[i] *= hannWindow_[i];
  }
}

}  // namespace tuneplay::audio::engine
