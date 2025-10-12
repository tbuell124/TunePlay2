#import "TunePlayAudioBufferCopier.h"

#import <os/log.h>

namespace {
os_log_t audioLog() {
  static os_log_t log = os_log_create("com.tuneplay.audio", "buffer");
  return log;
}
}

@interface TunePlayAudioBufferCopier () {
  AVAudioFormat *_targetFormat;
  AVAudioConverter *_converter;
  AVAudioPCMBuffer *_scratchBuffer;
}
@end

@implementation TunePlayAudioBufferCopier

- (instancetype)init {
  self = [super init];
  if (self) {
    _targetFormat = nil;
    _converter = nil;
    _scratchBuffer = nil;
  }
  return self;
}

- (float *)copyBuffer:(AVAudioPCMBuffer *)buffer frameCount:(AVAudioFrameCount)frameCount {
  if (!buffer || frameCount == 0) {
    return nullptr;
  }

  const AVAudioFormat *format = buffer.format;
  if (format.commonFormat == AVAudioPCMFormatFloat32 &&
      format.channelCount == 1 &&
      buffer.floatChannelData &&
      buffer.floatChannelData[0] != nullptr &&
      buffer.stride <= 1) {
    return buffer.floatChannelData[0];
  }

  if (!_targetFormat || _targetFormat.sampleRate != format.sampleRate) {
    _targetFormat = [[AVAudioFormat alloc] initStandardFormatWithSampleRate:format.sampleRate channels:1];
    _converter = nil;
  }

  if (!_converter || ![_converter.inputFormat isEqual:format]) {
    _converter = [[AVAudioConverter alloc] initFromFormat:format toFormat:_targetFormat];
    if (!_converter) {
      os_log_error(audioLog(), "Unable to build converter for format %{public}@", format);
      return nullptr;
    }
  }

  if (!_scratchBuffer || _scratchBuffer.frameCapacity < frameCount) {
    _scratchBuffer = [[AVAudioPCMBuffer alloc] initWithPCMFormat:_targetFormat frameCapacity:frameCount];
    if (!_scratchBuffer) {
      os_log_error(audioLog(), "Unable to allocate scratch buffer of size %u", frameCount);
      return nullptr;
    }
  }

  _scratchBuffer.frameLength = frameCount;

  __block BOOL hasProvidedInput = NO;
  NSError *conversionError = nil;

  AVAudioConverterInputBlock inputBlock = ^AVAudioBuffer *_Nullable(AVAudioPacketCount inNumberOfPackets,
                                                                   AVAudioConverterInputStatus *outStatus) {
    (void)inNumberOfPackets;
    if (hasProvidedInput) {
      *outStatus = AVAudioConverterInputStatus_EndOfStream;
      return nil;
    }

    hasProvidedInput = YES;
    *outStatus = AVAudioConverterInputStatus_HaveData;
    return buffer;
  };

  const BOOL conversionSuccess = [_converter convertToBuffer:_scratchBuffer
                                                       error:&conversionError
                                            withInputFromBlock:inputBlock];
  if (!conversionSuccess || conversionError) {
    os_log_error(audioLog(), "Audio conversion failed: %{public}@", conversionError);
    return nullptr;
  }

  if (!_scratchBuffer.floatChannelData || _scratchBuffer.floatChannelData[0] == nullptr) {
    os_log_error(audioLog(), "Scratch buffer missing float channel data");
    return nullptr;
  }

  return _scratchBuffer.floatChannelData[0];
}

@end
