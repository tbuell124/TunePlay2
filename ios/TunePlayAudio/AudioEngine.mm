#import "AudioEngine.h"

#import <AVFoundation/AVFoundation.h>

#include <memory>
#include "../app/audio/engine/PitchEngine.hpp"

@interface TPAudioEngine () {
  std::shared_ptr<tuneplay::audio::engine::PitchEngine> _pitchEngine;
}
@property(nonatomic, strong) AVAudioEngine *engine;
@end

@implementation TPAudioEngine

- (instancetype)initWithPitchEnginePointer:(void *)enginePtr {
  if (self = [super init]) {
    _engine = [[AVAudioEngine alloc] init];
    _pitchEngine = *reinterpret_cast<std::shared_ptr<tuneplay::audio::engine::PitchEngine> *>(enginePtr);
  }
  return self;
}

- (void)dealloc {
  [self stop];
}

- (void)start:(NSError **)error {
  AVAudioSession *session = [AVAudioSession sharedInstance];
  [session setCategory:AVAudioSessionCategoryPlayAndRecord
           withOptions:AVAudioSessionCategoryOptionMixWithOthers |
                       AVAudioSessionCategoryOptionDefaultToSpeaker
                 error:error];
  if (error && *error) {
    return;
  }

  [session setPreferredSampleRate:_pitchEngine->configuration().sampleRate error:error];
  if (error && *error) {
    return;
  }

  NSTimeInterval preferredIOBufferDuration =
      static_cast<NSTimeInterval>(_pitchEngine->configuration().hopSize /
                                  _pitchEngine->configuration().sampleRate);
  [session setPreferredIOBufferDuration:preferredIOBufferDuration error:error];
  if (error && *error) {
    return;
  }

  [session setActive:YES error:error];
  if (error && *error) {
    return;
  }

  AVAudioInputNode *inputNode = self.engine.inputNode;
  AVAudioFormat *format = [inputNode inputFormatForBus:0];
  AVAudioFrameCount bufferSize = static_cast<AVAudioFrameCount>(_pitchEngine->configuration().hopSize);

  __weak typeof(self) weakSelf = self;
  [inputNode removeTapOnBus:0];
  [inputNode installTapOnBus:0
                   bufferSize:bufferSize
                       format:format
                        block:^(AVAudioPCMBuffer * _Nonnull buffer, AVAudioTime * _Nonnull when) {
                          __strong typeof(self) strongSelf = weakSelf;
                          if (!strongSelf) {
                            return;
                          }
                          AVAudioFrameCount frames = buffer.frameLength;
                          if (buffer.format.channelCount == 0 || buffer.floatChannelData == nullptr) {
                            return;
                          }
                          float *channelData = buffer.floatChannelData[0];
                          double timestamp = [AVAudioTime secondsForHostTime:when.hostTime];
                          strongSelf->_pitchEngine->process(channelData, frames, timestamp);
                        }];

  [self.engine prepare];
  [self.engine startAndReturnError:error];
}

- (void)stop {
  [self.engine.inputNode removeTapOnBus:0];
  [self.engine stop];
}

@end
