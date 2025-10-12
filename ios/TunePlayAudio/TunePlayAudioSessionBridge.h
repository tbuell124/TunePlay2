#import <Foundation/Foundation.h>

NS_ASSUME_NONNULL_BEGIN

/// Objective-C bridge for the Swift TunePlayAudioSession singleton so that
/// Objective-C++ sources do not need to include the generated Swift header,
/// which pulls in heavy Expo dependencies that are unavailable during
/// compilation.
@interface TunePlayAudioSession : NSObject

/// Shared audio session singleton exposed from Swift.
+ (TunePlayAudioSession *)shared;

/// Configures the underlying AVAudioSession using the provided parameters.
/// The Swift implementation throws, which is surfaced here via the NSError
/// pattern that Objective-C callers expect.
- (BOOL)configureWithSampleRate:(double)sampleRate
                         hopSize:(uint32_t)hopSize
                           error:(NSError * _Nullable *)error;

/// Deactivates the AVAudioSession, mirroring the Swift implementation.
- (void)deactivate;

@end

NS_ASSUME_NONNULL_END
