#include "MonotonicClock.hpp"

#if defined(__APPLE__)
#include <mach/mach_time.h>
#elif defined(__ANDROID__)
#include <time.h>
#else
#include <chrono>
#endif

namespace tuneplay::audio::engine {

double monotonicSeconds() {
#if defined(__APPLE__)
  static mach_timebase_info_data_t timebase{};
  if (timebase.denom == 0) {
    mach_timebase_info(&timebase);
  }
  const auto absolute = mach_absolute_time();
  const long double nanos = static_cast<long double>(absolute) * static_cast<long double>(timebase.numer) /
                             static_cast<long double>(timebase.denom);
  return static_cast<double>(nanos / 1'000'000'000.0L);
#elif defined(__ANDROID__)
  timespec spec{};
  clock_gettime(CLOCK_MONOTONIC, &spec);
  return static_cast<double>(spec.tv_sec) + static_cast<double>(spec.tv_nsec) / 1'000'000'000.0;
#else
  const auto now = std::chrono::steady_clock::now();
  const auto sinceEpoch = now.time_since_epoch();
  return std::chrono::duration<double>(sinceEpoch).count();
#endif
}

}  // namespace tuneplay::audio::engine
