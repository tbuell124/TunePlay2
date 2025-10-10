#import "TunePlayMetalBufferCopier.h"

#import <os/log.h>

#include <cstring>

namespace {
constexpr NSUInteger kThreadgroupWidth = 64;

struct CopyUniforms {
  uint32_t count;
};

os_log_t audioLog() {
  static os_log_t log = os_log_create("com.tuneplay.audio", "metal");
  return log;
}
}  // namespace

@interface TunePlayMetalBufferCopier () {
  id<MTLDevice> _device;
  id<MTLCommandQueue> _commandQueue;
  id<MTLComputePipelineState> _pipeline;
  id<MTLBuffer> _inputBuffer;
  id<MTLBuffer> _outputBuffer;
  id<MTLBuffer> _uniformBuffer;
  NSUInteger _bufferCapacity;
}
@end

@implementation TunePlayMetalBufferCopier

- (instancetype)init {
  self = [super init];
  if (self) {
    _device = MTLCreateSystemDefaultDevice();
    if (_device) {
      _commandQueue = [_device newCommandQueue];
      NSError *error = nil;
      id<MTLLibrary> library = [_device newDefaultLibrary];
      if (!library) {
        os_log_error(audioLog(), "Unable to load default Metal library");
      } else {
        id<MTLFunction> function = [library newFunctionWithName:@"tuneplay_copy_audio"];
        if (!function) {
          os_log_error(audioLog(), "Unable to find tuneplay_copy_audio kernel");
        } else {
          _pipeline = [_device newComputePipelineStateWithFunction:function error:&error];
          if (!_pipeline || error) {
            os_log_error(audioLog(), "Unable to create compute pipeline: %{public}@", error);
          }
        }
      }
    }
  }
  return self;
}

- (float *)copyBuffer:(AVAudioPCMBuffer *)buffer frameCount:(AVAudioFrameCount)frameCount {
  if (!_device || !_commandQueue || !_pipeline || frameCount == 0) {
    if (buffer.format.commonFormat != AVAudioPCMFormatFloat32) {
      return nullptr;
    }
    return buffer.floatChannelData ? buffer.floatChannelData[0] : nullptr;
  }

  const NSUInteger byteCount = static_cast<NSUInteger>(frameCount) * sizeof(float);
  if (!_inputBuffer || _inputBuffer.length < byteCount) {
    _inputBuffer = [_device newBufferWithLength:byteCount options:MTLResourceStorageModeShared];
  }
  if (!_outputBuffer || _outputBuffer.length < byteCount) {
    _outputBuffer = [_device newBufferWithLength:byteCount options:MTLResourceStorageModeShared];
  }
  if (!_uniformBuffer || _uniformBuffer.length < sizeof(CopyUniforms)) {
    _uniformBuffer = [_device newBufferWithLength:sizeof(CopyUniforms) options:MTLResourceStorageModeShared];
  }

  if (!buffer.floatChannelData || buffer.format.commonFormat != AVAudioPCMFormatFloat32) {
    return nullptr;
  }

  memcpy(_inputBuffer.contents, buffer.floatChannelData[0], byteCount);

  auto *uniforms = reinterpret_cast<CopyUniforms *>(_uniformBuffer.contents);
  uniforms->count = static_cast<uint32_t>(frameCount);

  id<MTLCommandBuffer> commandBuffer = [_commandQueue commandBuffer];
  id<MTLComputeCommandEncoder> encoder = [commandBuffer computeCommandEncoder];
  [encoder setComputePipelineState:_pipeline];
  [encoder setBuffer:_inputBuffer offset:0 atIndex:0];
  [encoder setBuffer:_outputBuffer offset:0 atIndex:1];
  [encoder setBuffer:_uniformBuffer offset:0 atIndex:2];

  const NSUInteger threadgroupWidth = MIN(kThreadgroupWidth, _pipeline.maxTotalThreadsPerThreadgroup);
  const NSUInteger threadgroupCount = (byteCount / sizeof(float) + threadgroupWidth - 1) / threadgroupWidth;
  MTLSize threadsPerGroup = MTLSizeMake(threadgroupWidth, 1, 1);
  MTLSize threads = MTLSizeMake(threadgroupCount * threadgroupWidth, 1, 1);
  [encoder dispatchThreads:threads threadsPerThreadgroup:threadsPerGroup];
  [encoder endEncoding];

  [commandBuffer commit];
  [commandBuffer waitUntilCompleted];

  return static_cast<float *>(_outputBuffer.contents);
}

@end
