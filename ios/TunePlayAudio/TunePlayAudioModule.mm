#import "TunePlayAudioModule.h"

#import <React/RCTBridge.h>
#import <React/RCTLog.h>
#import <ReactCommon/RuntimeExecutor.h>
#if __has_include(<React/RCTBridge+Private.h>)
#import <React/RCTBridge+Private.h>
#endif
#if __has_include(<React/RCTCxxBridge.h>)
#import <React/RCTCxxBridge.h>
#endif
#if __has_include(<React/RCTJSThread.h>)
#import <React/RCTJSThread.h>
#endif
#import <objc/message.h>
#include <ReactCommon/jsi/jsi.h>
#include <functional>

#if __has_include(<React/RCTBridge.h>)
@interface RCTBridge (TunePlayRuntimeExecutorCompatibility)
- (facebook::react::RuntimeExecutor)runtimeExecutor;
@end
#endif

#if __has_include(<React/RCTCxxBridge.h>)
@interface RCTCxxBridge (TunePlayRuntimeAccessor)
- (facebook::react::RuntimeExecutor)runtimeExecutor;
- (facebook::jsi::Runtime *)runtime;
- (facebook::jsi::Runtime *)jsiRuntime;
@end
#endif

#import "TunePlayAudioEngine.h"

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

facebook::react::RuntimeExecutor ResolveRuntimeExecutor(RCTBridge *bridge) {
  if (bridge == nil) {
    return {};
  }

#if __has_include(<React/RCTBridge+Private.h>)
  {
    facebook::react::RuntimeExecutor executor = RCTRuntimeExecutorFromBridge(bridge);
    if (executor) {
      return executor;
    }
  }
#endif

  SEL runtimeExecutorSelector = @selector(runtimeExecutor);
  if ([bridge respondsToSelector:runtimeExecutorSelector]) {
    IMP implementation = [bridge methodForSelector:runtimeExecutorSelector];
    if (implementation != nullptr) {
      using RuntimeExecutorGetter = facebook::react::RuntimeExecutor (*)(id, SEL);
      auto getter = reinterpret_cast<RuntimeExecutorGetter>(implementation);
      facebook::react::RuntimeExecutor executor = getter(bridge, runtimeExecutorSelector);
      if (executor) {
        return executor;
      }
    }
  }

#if __has_include(<React/RCTCxxBridge.h>) && __has_include(<React/RCTJSThread.h>)
  RCTBridge *batchedBridge = bridge.batchedBridge;
  if ([batchedBridge isKindOfClass:[RCTCxxBridge class]]) {
    RCTCxxBridge *cxxBridge = (RCTCxxBridge *)batchedBridge;
    __weak RCTCxxBridge *weakBridge = cxxBridge;
    return [weakBridge](std::function<void(facebook::jsi::Runtime &)> &&callback) {
      RCTExecuteOnJSThread(^{
        RCTCxxBridge *strongBridge = weakBridge;
        if (!strongBridge) {
          return;
        }

        facebook::jsi::Runtime *runtime = nullptr;
        SEL runtimeSelector = @selector(runtime);
        SEL jsiRuntimeSelector = @selector(jsiRuntime);
        if ([strongBridge respondsToSelector:runtimeSelector]) {
          IMP implementation = [strongBridge methodForSelector:runtimeSelector];
          if (implementation != nullptr) {
            using RuntimeGetter = facebook::jsi::Runtime *(*)(id, SEL);
            auto getter = reinterpret_cast<RuntimeGetter>(implementation);
            runtime = getter(strongBridge, runtimeSelector);
          }
        } else if ([strongBridge respondsToSelector:jsiRuntimeSelector]) {
          IMP implementation = [strongBridge methodForSelector:jsiRuntimeSelector];
          if (implementation != nullptr) {
            using RuntimeGetter = facebook::jsi::Runtime *(*)(id, SEL);
            auto getter = reinterpret_cast<RuntimeGetter>(implementation);
            runtime = getter(strongBridge, jsiRuntimeSelector);
          }
        }

        if (!runtime) {
          return;
        }

        callback(*runtime);
      });
    };
  }
#endif

  return {};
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
  facebook::react::RuntimeExecutor runtimeExecutor = ResolveRuntimeExecutor(bridge);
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
