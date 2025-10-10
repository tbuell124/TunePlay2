#include <metal_stdlib>
using namespace metal;

struct CopyUniforms {
  uint count;
};

kernel void tuneplay_copy_audio(const device float *input [[buffer(0)]],
                                device float *output [[buffer(1)]],
                                constant CopyUniforms &uniforms [[buffer(2)]],
                                uint index [[thread_position_in_grid]]) {
  if (index >= uniforms.count) {
    return;
  }
  output[index] = input[index];
}
