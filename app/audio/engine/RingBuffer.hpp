#pragma once

#include <atomic>
#include <cstddef>
#include <optional>
#include <stdexcept>
#include <vector>

namespace tuneplay::audio::engine {

template <typename T>
class RingBuffer {
 public:
  explicit RingBuffer(std::size_t capacity)
      : capacity_(capacity),
        mask_(capacity - 1),
        storage_(capacity) {
    // Enforce power-of-two capacity for cheaper masking.
    if ((capacity_ & mask_) != 0) {
      throw std::invalid_argument("RingBuffer capacity must be a power of two");
    }
  }

  RingBuffer(const RingBuffer&) = delete;
  RingBuffer& operator=(const RingBuffer&) = delete;

  bool push(const T& item) {
    const auto head = head_.load(std::memory_order_relaxed);
    const auto next = (head + 1) & mask_;
    if (next == tail_.load(std::memory_order_acquire)) {
      return false;
    }
    storage_[head] = item;
    head_.store(next, std::memory_order_release);
    return true;
  }

  std::optional<T> pop() {
    const auto tail = tail_.load(std::memory_order_relaxed);
    if (tail == head_.load(std::memory_order_acquire)) {
      return std::nullopt;
    }
    auto value = storage_[tail];
    tail_.store((tail + 1) & mask_, std::memory_order_release);
    return value;
  }

  void clear() {
    tail_.store(head_.load(std::memory_order_relaxed), std::memory_order_release);
  }

 private:
  const std::size_t capacity_;
  const std::size_t mask_;
  std::vector<T> storage_;
  std::atomic<std::size_t> head_{0};
  std::atomic<std::size_t> tail_{0};
};

}  // namespace tuneplay::audio::engine
