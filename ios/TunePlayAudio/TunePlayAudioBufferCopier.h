#import <AVFoundation/AVFoundation.h>
#import <Foundation/Foundation.h>

NS_ASSUME_NONNULL_BEGIN

/// Helper that produces a contiguous mono float buffer from arbitrary audio
/// input formats so the DSP engine always receives predictable memory.
@interface TunePlayAudioBufferCopier : NSObject

/// Returns a pointer to contiguous float samples for the provided buffer. When
/// no conversion is required the original buffer pointer is returned to avoid
/// extra work.
- (float *)copyBuffer:(AVAudioPCMBuffer *)buffer frameCount:(AVAudioFrameCount)frameCount;

@end

NS_ASSUME_NONNULL_END
