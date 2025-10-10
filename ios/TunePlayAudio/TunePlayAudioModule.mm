#import "TunePlayAudioModule.h"

#import <React/RCTBridge+Private.h>
#import <React/RCTBridge.h>
#import <React/RCTCxxBridge.h>
#import <React/RCTLog.h>

#import "TunePlayAudioEngine.h"

#include <memory>
#include <mutex>

#include "../../app/audio/engine/PitchEngine.hpp"
#include "../../app/jsi/TunePlayAudioHostObject.hpp"

using namespace tuneplay::audio::engine;

namespace {
std::mutex &globalMutex() {
  static std::mutex mutex;
  return mutex;
}

std::shared_ptr<PitchEngine> &globalPitchEngine() {
  static std::shared_ptr<PitchEngine> engine;
  return engine;
}

TunePlayAudioEngine *&globalAudioEngine() {
  static TunePlayAudioEngine *engine = nil;
  return engine;
}

std::shared_ptr<PitchEngine> ensurePitchEngineLocked() {
  auto &engine = globalPitchEngine();
  if (!engine) {
    engine = std::make_shared<PitchEngine>(PitchEngine::Configuration{});
  }
  return engine;
}

void ensureAudioEngineLocked() {
  auto &audioEngine = globalAudioEngine();
  if (!audioEngine) {
    audioEngine = [[TunePlayAudioEngine alloc] initWithPitchEngine:ensurePitchEngineLocked()];
  }
}

void destroyEnginesLocked() {
  auto &audioEngine = globalAudioEngine();
  if (audioEngine) {
    [audioEngine stop];
    audioEngine = nil;
  }
  globalPitchEngine().reset();
}
}  // namespace

@implementation TunePlayAudioModule

@synthesize bridge = _bridge;

RCT_EXPORT_MODULE()

+ (BOOL)requiresMainQueueSetup {
  return NO;
}

- (void)invalidate {
  dispatch_async(dispatch_get_main_queue(), ^{
    std::lock_guard<std::mutex> lock(globalMutex());
    destroyEnginesLocked();
  });
}

- (void)dealloc {
  [self invalidate];
}

RCT_EXPORT_BLOCKING_SYNCHRONOUS_METHOD(install) {
  RCTCxxBridge *cxxBridge = (RCTCxxBridge *)self.bridge;
  if (!cxxBridge || !cxxBridge.runtime) {
    RCTLogError(@"TunePlayAudioModule: runtime is unavailable during install");
    return @NO;
  }

  {
    std::lock_guard<std::mutex> lock(globalMutex());
    auto pitchEngine = ensurePitchEngineLocked();
    tuneplay::jsi::installTunePlayAudioBinding(*cxxBridge.runtime, pitchEngine);
  }

  dispatch_async(dispatch_get_main_queue(), ^{
    std::lock_guard<std::mutex> lock(globalMutex());
    ensureAudioEngineLocked();
  });

  return @YES;
}

RCT_EXPORT_METHOD(start:(RCTPromiseResolveBlock)resolve rejecter:(RCTPromiseRejectBlock)reject) {
  dispatch_async(dispatch_get_main_queue(), ^{
    std::lock_guard<std::mutex> lock(globalMutex());
    ensureAudioEngineLocked();
    NSError *error = nil;
    [globalAudioEngine() reloadConfigurationIfNeeded];
    if ([globalAudioEngine() start:&error]) {
      resolve(@(YES));
    } else {
      NSString *message = error.localizedDescription ?: @"Unable to start audio engine";
      reject(@"audio_start_failed", message, error);
    }
  });
}

RCT_EXPORT_METHOD(stop) {
  dispatch_async(dispatch_get_main_queue(), ^{
    std::lock_guard<std::mutex> lock(globalMutex());
    TunePlayAudioEngine *engine = globalAudioEngine();
    if (engine) {
      [engine stop];
    }
  });
}

@end
