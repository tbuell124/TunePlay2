#include "PitchEngine.hpp"

namespace tuneplay::audio::engine {

PitchEngine::PitchEngine(const Configuration& configuration)
    : configuration_(configuration) {}

void PitchEngine::process(const float* data, std::size_t frameCount, double timestampSeconds) {
  (void)data;
  (void)frameCount;
  (void)timestampSeconds;
}

bool PitchEngine::popFrame(tuneplay::audio::dsp::PitchFrame& frame) {
  (void)frame;
  return false;
}

void PitchEngine::reset() {}

PitchEngine::Configuration PitchEngine::configuration() const {
  std::lock_guard<std::mutex> lock(mutex_);
  return configuration_;
}

void PitchEngine::applyConfiguration(const Configuration& configuration) {
  std::lock_guard<std::mutex> lock(mutex_);
  configuration_ = configuration;
}

}  // namespace tuneplay::audio::engine
