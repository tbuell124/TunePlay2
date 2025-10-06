#import <React/RCTBridge+Private.h>
#import <React/RCTBridgeModule.h>
#import <ReactCommon/CallInvoker.h>

#import "AudioEngine.h"

#include <memory>
#include "../app/audio/engine/PitchEngine.hpp"
#include "../app/jsi/TunePlayAudioHostObject.hpp"

@interface TunePlayAudioModule : NSObject <RCTBridgeModule>
@end

@implementation TunePlayAudioModule {
  std::shared_ptr<tuneplay::audio::engine::PitchEngine> _pitchEngine;
  TPAudioEngine *_audioEngine;
}

RCT_EXPORT_MODULE();

- (instancetype)init {
  if (self = [super init]) {
    tuneplay::audio::engine::PitchEngine::Configuration config;
    _pitchEngine = std::make_shared<tuneplay::audio::engine::PitchEngine>(config);
    _audioEngine = [[TPAudioEngine alloc] initWithPitchEnginePointer:&_pitchEngine];
  }
  return self;
}

+ (BOOL)requiresMainQueueSetup {
  return YES;
}

- (void)invalidate {
  [_audioEngine stop];
}

RCT_EXPORT_BLOCKING_SYNCHRONOUS_METHOD(install) {
  RCTBridge *bridge = self.bridge;
  if (!bridge) {
    return @NO;
  }
  auto runtime = reinterpret_cast<facebook::jsi::Runtime *>(bridge.runtime);
  if (!runtime) {
    return @NO;
  }
  tuneplay::jsi::installTunePlayAudioBinding(*runtime, _pitchEngine);
  return @YES;
}

RCT_EXPORT_METHOD(start:(RCTPromiseResolveBlock)resolve rejecter:(RCTPromiseRejectBlock)reject) {
  NSError *error = nil;
  [_audioEngine start:&error];
  if (error) {
    reject(@"audio_error", error.localizedDescription, error);
    return;
  }
  resolve(@YES);
}

RCT_EXPORT_METHOD(stop) {
  [_audioEngine stop];
}

@end
