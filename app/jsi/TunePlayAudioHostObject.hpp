#pragma once

#include <jsi/jsi.h>

#include <cstddef>
#include <memory>

#include "../audio/engine/PitchEngine.hpp"

namespace tuneplay::jsi {

class TunePlayAudioHostObject : public facebook::jsi::HostObject {
 public:
  explicit TunePlayAudioHostObject(std::shared_ptr<tuneplay::audio::engine::PitchEngine> engine);

  facebook::jsi::Value get(facebook::jsi::Runtime& runtime, const facebook::jsi::PropNameID& name) override;

  void set(facebook::jsi::Runtime&, const facebook::jsi::PropNameID&, const facebook::jsi::Value&) override {}

 private:
  facebook::jsi::Value start(facebook::jsi::Runtime& runtime, const facebook::jsi::Value* args, size_t count);
  facebook::jsi::Value stop(facebook::jsi::Runtime& runtime, const facebook::jsi::Value* args, size_t count);
  facebook::jsi::Value poll(facebook::jsi::Runtime& runtime, const facebook::jsi::Value* args, size_t count);
  facebook::jsi::Value configure(facebook::jsi::Runtime& runtime, const facebook::jsi::Value* args, size_t count);

  std::shared_ptr<tuneplay::audio::engine::PitchEngine> engine_;
  bool isRunning_{false};
};

void installTunePlayAudioBinding(facebook::jsi::Runtime& runtime,
                                 std::shared_ptr<tuneplay::audio::engine::PitchEngine> engine);

}  // namespace tuneplay::jsi
