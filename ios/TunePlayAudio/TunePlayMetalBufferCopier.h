#import <AVFoundation/AVFoundation.h>
#import <Foundation/Foundation.h>
#import <Metal/Metal.h>

NS_ASSUME_NONNULL_BEGIN

/// Helper object that leverages a small Metal compute pipeline to stage audio samples
/// into a contiguous float buffer before the DSP engine consumes them.
@interface TunePlayMetalBufferCopier : NSObject

/// Copies the provided buffer into a GPU-backed staging buffer and returns a pointer
/// to contiguous float samples. When Metal is unavailable the original pointer is returned.
- (float *)copyBuffer:(AVAudioPCMBuffer *)buffer frameCount:(AVAudioFrameCount)frameCount;

@end

NS_ASSUME_NONNULL_END
