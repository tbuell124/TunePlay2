#import "TunePlayAudioEngine.h"

#import <AVFoundation/AVFoundation.h>
#import <QuartzCore/QuartzCore.h>
#import <os/log.h>

#import "TunePlayAudioBufferCopier.h"
#import "TunePlayAudioSessionBridge.h"

#include <algorithm>
#include <utility>

#include "../../app/audio/engine/PitchEngine.hpp"

namespace {
os_log_t audioEngineLog() {
  static os_log_t log = os_log_create("com.tuneplay.audio", "engine");
  return log;
}

double hostTimeToSeconds(uint64_t hostTime) {
  if (hostTime == 0) {
    return CACurrentMediaTime();
  }
  return [AVAudioTime secondsForHostTime:hostTime];
}
}

@interface TunePlayAudioEngine () {
  std::shared_ptr<tuneplay::audio::engine::PitchEngine> _pitchEngine;
  AVAudioEngine *_engine;
  TunePlayAudioBufferCopier *_copier;
  BOOL _running;
  tuneplay::audio::engine::PitchEngine::Configuration _lastConfiguration;
}

- (void)handleBuffer:(AVAudioPCMBuffer *)buffer time:(AVAudioTime *)time;

@end

@implementation TunePlayAudioEngine

- (instancetype)initWithPitchEngine:(std::shared_ptr<tuneplay::audio::engine::PitchEngine>)pitchEngine {
  self = [super init];
  if (self) {
    _pitchEngine = std::move(pitchEngine);
    _engine = [[AVAudioEngine alloc] init];
    _copier = [[TunePlayAudioBufferCopier alloc] init];
    _running = NO;
    if (_pitchEngine) {
      _lastConfiguration = _pitchEngine->configuration();
    } else {
      _lastConfiguration = {};
    }
  }
  return self;
}

- (BOOL)start:(NSError *__autoreleasing  _Nullable *)error {
  if (_running) {
    return YES;
  }

  if (!_pitchEngine) {
    os_log_error(audioEngineLog(), "Pitch engine unavailable; cannot start audio");
    if (error) {
      *error = [NSError errorWithDomain:@"com.tuneplay.audio" code:1 userInfo:@{NSLocalizedDescriptionKey : @"Pitch engine unavailable"}];
    }
    return NO;
  }

  _lastConfiguration = _pitchEngine->configuration();
  NSError *sessionError = nil;
  if (![[TunePlayAudioSession shared] configureWithSampleRate:_lastConfiguration.sampleRate hopSize:(uint32_t)_lastConfiguration.hopSize error:&sessionError]) {
    os_log_error(audioEngineLog(), "Failed to configure audio session: %{public}@", sessionError);
    if (error) {
      *error = sessionError;
    }
    return NO;
  }

  AVAudioInputNode *inputNode = _engine.inputNode;
  if (!inputNode) {
    os_log_error(audioEngineLog(), "AVAudioEngine input node unavailable");
    if (error) {
      *error = [NSError errorWithDomain:@"com.tuneplay.audio" code:2 userInfo:@{NSLocalizedDescriptionKey : @"Input node unavailable"}];
    }
    return NO;
  }

  const auto hopSize = std::max<std::size_t>(1, _lastConfiguration.hopSize);
  const AVAudioFrameCount bufferSize = static_cast<AVAudioFrameCount>(hopSize);
  AVAudioFormat *format = [[AVAudioFormat alloc] initStandardFormatWithSampleRate:_lastConfiguration.sampleRate channels:1];

  [inputNode removeTapOnBus:0];
  __weak TunePlayAudioEngine *weakSelf = self;
  [inputNode installTapOnBus:0 bufferSize:bufferSize format:format block:^(AVAudioPCMBuffer *buffer, AVAudioTime *when) {
    __strong TunePlayAudioEngine *strongSelf = weakSelf;
    if (!strongSelf) {
      return;
    }
    [strongSelf handleBuffer:buffer time:when];
  }];

  [_engine prepare];
  NSError *engineError = nil;
  if (![_engine startAndReturnError:&engineError]) {
    os_log_error(audioEngineLog(), "Failed to start AVAudioEngine: %{public}@", engineError);
    [inputNode removeTapOnBus:0];
    [[TunePlayAudioSession shared] deactivate];
    if (error) {
      *error = engineError;
    }
    return NO;
  }

  _running = YES;
  return YES;
}

- (void)stop {
  if (!_engine) {
    return;
  }

  [[_engine inputNode] removeTapOnBus:0];
  [_engine stop];
  [_engine reset];
  _running = NO;
  [[TunePlayAudioSession shared] deactivate];
}

- (BOOL)isRunning {
  return _running;
}

- (void)reloadConfigurationIfNeeded {
  if (!_pitchEngine) {
    return;
  }
  auto configuration = _pitchEngine->configuration();
  if (configuration.sampleRate != _lastConfiguration.sampleRate || configuration.hopSize != _lastConfiguration.hopSize) {
    const BOOL wasRunning = _running;
    [self stop];
    _lastConfiguration = configuration;
    if (wasRunning) {
      [self start:nil];
    }
  }
}

- (void)handleBuffer:(AVAudioPCMBuffer *)buffer time:(AVAudioTime *)time {
  if (!_pitchEngine || buffer.frameLength == 0) {
    return;
  }

  float *samples = [_copier copyBuffer:buffer frameCount:buffer.frameLength];
  if (!samples) {
    return;
  }

  double timestamp = CACurrentMediaTime();
  if (time) {
    timestamp = hostTimeToSeconds(time.hostTime);
    if (time.hostTime == 0 && time.sampleTime != 0 && _lastConfiguration.sampleRate > 0.0) {
      const double sampleSeconds = static_cast<double>(time.sampleTime) / _lastConfiguration.sampleRate;
      timestamp = sampleSeconds;
    }
  }
  _pitchEngine->process(samples, static_cast<std::size_t>(buffer.frameLength), timestamp);
}

@end
