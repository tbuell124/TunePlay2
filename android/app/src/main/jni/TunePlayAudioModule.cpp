#include <jni.h>

#include <android/log.h>
#include <mutex>

#include "OboeAudioEngine.hpp"
#include "../../../app/audio/engine/PitchEngine.hpp"
#include "../../../app/jsi/TunePlayAudioHostObject.hpp"

namespace {
constexpr const char* kTag = "TunePlayAudio";

std::mutex& globalMutex() {
  static std::mutex mutex;
  return mutex;
}

std::shared_ptr<tuneplay::audio::engine::PitchEngine>& globalPitchEngine() {
  static std::shared_ptr<tuneplay::audio::engine::PitchEngine> engine;
  return engine;
}

std::unique_ptr<tuneplay::audio::android::OboeAudioEngine>& globalAudioEngine() {
  static std::unique_ptr<tuneplay::audio::android::OboeAudioEngine> engine;
  return engine;
}

std::shared_ptr<tuneplay::audio::engine::PitchEngine> ensurePitchEngineLocked() {
  auto& engine = globalPitchEngine();
  if (!engine) {
    tuneplay::audio::engine::PitchEngine::Configuration configuration{};
    engine = std::make_shared<tuneplay::audio::engine::PitchEngine>(configuration);
  }
  return engine;
}

void ensureAudioEngineLocked() {
  auto& audioEngine = globalAudioEngine();
  if (!audioEngine) {
    audioEngine = std::make_unique<tuneplay::audio::android::OboeAudioEngine>(ensurePitchEngineLocked());
  }
}

}  // namespace

extern "C" JNIEXPORT jboolean JNICALL
Java_com_tuneplayaudio_TunePlayAudioModule_nativeInstall(JNIEnv* env, jobject thiz,
                                                         jlong runtimePointer) {
  if (runtimePointer == 0) {
    __android_log_print(ANDROID_LOG_ERROR, kTag, "Runtime pointer is null during install");
    return JNI_FALSE;
  }

  std::lock_guard<std::mutex> lock(globalMutex());
  ensureAudioEngineLocked();

  auto runtime = reinterpret_cast<facebook::jsi::Runtime*>(runtimePointer);
  if (!runtime) {
    __android_log_print(ANDROID_LOG_ERROR, kTag, "Failed to cast runtime pointer");
    return JNI_FALSE;
  }

  tuneplay::jsi::installTunePlayAudioBinding(*runtime, ensurePitchEngineLocked());
  return JNI_TRUE;
}

extern "C" JNIEXPORT void JNICALL
Java_com_tuneplayaudio_TunePlayAudioModule_nativeEnsureEngine(JNIEnv*, jobject) {
  std::lock_guard<std::mutex> lock(globalMutex());
  ensureAudioEngineLocked();
}

extern "C" JNIEXPORT jint JNICALL
Java_com_tuneplayaudio_TunePlayAudioModule_nativeStart(JNIEnv*, jobject) {
  std::lock_guard<std::mutex> lock(globalMutex());
  ensureAudioEngineLocked();
  auto& audioEngine = globalAudioEngine();
  if (!audioEngine) {
    return static_cast<jint>(tuneplay::audio::android::OboeAudioEngine::StartStatus::PitchEngineUnavailable);
  }

  if (audioEngine->isRunning()) {
    audioEngine->stop();
  }

  const auto result = audioEngine->start();
  return static_cast<jint>(result.status);
}

extern "C" JNIEXPORT void JNICALL
Java_com_tuneplayaudio_TunePlayAudioModule_nativeStop(JNIEnv*, jobject) {
  std::lock_guard<std::mutex> lock(globalMutex());
  auto& audioEngine = globalAudioEngine();
  if (audioEngine) {
    audioEngine->stop();
  }
}

extern "C" JNIEXPORT void JNICALL
Java_com_tuneplayaudio_TunePlayAudioModule_nativeDestroy(JNIEnv*, jobject) {
  std::lock_guard<std::mutex> lock(globalMutex());
  auto& audioEngine = globalAudioEngine();
  if (audioEngine) {
    audioEngine->stop();
    audioEngine.reset();
  }
  globalPitchEngine().reset();
}
