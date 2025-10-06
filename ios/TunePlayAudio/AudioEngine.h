#import <Foundation/Foundation.h>

#ifdef __cplusplus
#include <memory>
namespace tuneplay {
namespace audio {
namespace engine {
class PitchEngine;
}  // namespace engine
}  // namespace audio
}  // namespace tuneplay
#endif

NS_ASSUME_NONNULL_BEGIN

@interface TPAudioEngine : NSObject

- (instancetype)initWithPitchEnginePointer:(void *)enginePtr;

- (void)start:(NSError **)error;

- (void)stop;

@end

NS_ASSUME_NONNULL_END
