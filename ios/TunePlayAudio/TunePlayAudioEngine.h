#import <Foundation/Foundation.h>

@class AVAudioPCMBuffer;
@class AVAudioTime;

#ifdef __cplusplus
#include <memory>

namespace tuneplay::audio::engine {
class PitchEngine;
}
#endif

NS_ASSUME_NONNULL_BEGIN

/// Thin Objective-C++ wrapper that drives AVAudioEngine and feeds samples
/// into the shared C++ PitchEngine instance.
@interface TunePlayAudioEngine : NSObject

- (instancetype)init NS_UNAVAILABLE;

#ifdef __cplusplus
- (instancetype)initWithPitchEngine:(std::shared_ptr<tuneplay::audio::engine::PitchEngine>)pitchEngine NS_DESIGNATED_INITIALIZER;
#endif

- (BOOL)start:(NSError * _Nullable *)error;
- (void)stop;
- (BOOL)isRunning;
- (void)reloadConfigurationIfNeeded;

@end

NS_ASSUME_NONNULL_END
