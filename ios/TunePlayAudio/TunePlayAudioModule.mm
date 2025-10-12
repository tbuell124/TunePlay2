#import "TunePlayAudioModule.h"

#import <React/RCTBridge+Private.h>
#import <React/RCTBridge.h>
#import <React/RCTLog.h>
#import <ReactCommon/RuntimeExecutor.h>

#import "TunePlayAudioEngine.h"

// Forward declare the runtimeExecutor selector when it is not exposed by the
// public RCTBridge headers used by the current React Native version. This keeps
// the build compatible with both legacy and newer bridge implementations while
// still allowing the runtimeExecutor availability checks below to work at
// runtime.
@interface RCTBridge (TunePlayRuntimeExecutor)
- (facebook::react::RuntimeExecutor)runtimeExecutor;
@end

#include <memory>
#include <mutex>
#include <string>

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

TunePlayAudioEngine *__strong &globalAudioEngine() {
  static TunePlayAudioEngine *__strong engine = nil;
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
  RCTBridge *bridge = self.bridge;
  if (![bridge respondsToSelector:@selector(runtimeExecutor)]) {
    RCTLogError(@"TunePlayAudioModule: bridge runtime executor is unavailable");
    return @NO;
  }

  auto runtimeExecutor = [bridge runtimeExecutor];
  if (!runtimeExecutor) {
    RCTLogError(@"TunePlayAudioModule: runtime executor is unavailable during install");
    return @NO;
  }

  std::shared_ptr<PitchEngine> pitchEngine;
  {
    std::lock_guard<std::mutex> lock(globalMutex());
    pitchEngine = ensurePitchEngineLocked();
  }

  struct InstallErrorState {
    std::mutex mutex;
    bool hasError{false};
    std::string message;
  };

  auto errorState = std::make_shared<InstallErrorState>();
  auto semaphore = dispatch_semaphore_create(0);

  runtimeExecutor([pitchEngine, semaphore, errorState](facebook::jsi::Runtime &runtime) {
    try {
      tuneplay::jsi::installTunePlayAudioBinding(runtime, pitchEngine);
    } catch (const std::exception &error) {
      std::lock_guard<std::mutex> lock(errorState->mutex);
      errorState->hasError = true;
      errorState->message = std::string("TunePlayAudioModule: failed to install binding - ") +
                            error.what();
    } catch (...) {
      std::lock_guard<std::mutex> lock(errorState->mutex);
      errorState->hasError = true;
      errorState->message =
          "TunePlayAudioModule: failed to install binding due to an unknown error";
    }
    dispatch_semaphore_signal(semaphore);
  });

  dispatch_semaphore_wait(semaphore, DISPATCH_TIME_FOREVER);

  bool hasError = false;
  std::string errorMessage;
  {
    std::lock_guard<std::mutex> lock(errorState->mutex);
    hasError = errorState->hasError;
    errorMessage = errorState->message;
  }

  if (hasError) {
    RCTLogError(@"%s", errorMessage.c_str());
    return @NO;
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
