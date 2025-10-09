package com.tuneplayaudio

import android.util.Log
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

/**
 * React Native bridge that exposes the native audio engine to JavaScript.
 *
 * The JS layer synchronously calls [install] to register the JSI host object. Subsequent calls to
 * [start] and [stop] control the underlying Oboe/AAudio engine via JNI.
 */
class TunePlayAudioModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    companion object {
        init {
            // Load the shared library that contains the JNI bindings and Oboe audio engine.
            System.loadLibrary("tuneplayaudio")
        }

        private const val TAG = "TunePlayAudio"
    }

    override fun getName(): String = "TunePlayAudioModule"

    override fun initialize() {
        super.initialize()
        // Ensure we always have a valid engine backing the host object even if JS fails to call install.
        reactApplicationContext.runOnNativeModulesQueueThread {
            ensureEngineCreated()
        }
    }

    override fun onCatalystInstanceDestroy() {
        super.onCatalystInstanceDestroy()
        reactApplicationContext.runOnNativeModulesQueueThread {
            try {
                nativeStop()
            } catch (t: Throwable) {
                Log.w(TAG, "Failed to stop audio engine during teardown", t)
            }
            nativeDestroy()
        }
    }

    @ReactMethod(isBlockingSynchronousMethod = true)
    fun install(): Boolean {
        val runtimePtr = reactApplicationContext.javaScriptContextHolder?.get() ?: return false
        val installed = nativeInstall(runtimePtr)
        if (installed) {
            ensureEngineCreated()
        }
        return installed
    }

    @ReactMethod
    fun start(promise: Promise) {
        reactApplicationContext.runOnNativeModulesQueueThread {
            try {
                ensureEngineCreated()
                val status = EngineStartStatus.fromNative(nativeStart())
                if (status == EngineStartStatus.SUCCESS) {
                    promise.resolve(true)
                } else {
                    Log.w(TAG, "Native audio engine failed with status: ${status.errorCode}")
                    promise.reject(status.errorCode, status.message)
                }
            } catch (t: Throwable) {
                Log.e(TAG, "Failed to start audio engine", t)
                promise.reject("audio_start_error", t)
            }
        }
    }

    @ReactMethod
    fun stop() {
        reactApplicationContext.runOnNativeModulesQueueThread {
            try {
                nativeStop()
            } catch (t: Throwable) {
                Log.w(TAG, "Failed to stop audio engine", t)
            }
        }
    }

    private fun ensureEngineCreated() {
        try {
            nativeEnsureEngine()
        } catch (t: Throwable) {
            // The engine will be created lazily on the first successful install/start invocation.
            Log.w(TAG, "Unable to create native pitch engine", t)
        }
    }

    private external fun nativeInstall(jsRuntimePointer: Long): Boolean
    private external fun nativeStart(): Int

    private enum class EngineStartStatus(
        val nativeCode: Int,
        val errorCode: String,
        val message: String,
    ) {
        SUCCESS(0, "audio_start_success", "Audio engine started"),
        ENGINE_UNAVAILABLE(1, "audio_start_engine_unavailable", "Pitch engine is unavailable"),
        STREAM_OPEN_FAILED(2, "audio_start_stream_open_failed", "Unable to open the audio input stream"),
        STREAM_START_FAILED(3, "audio_start_stream_start_failed", "Unable to start the audio input stream"),
        UNKNOWN(-1, "audio_start_unknown", "Audio engine failed to start");

        companion object {
            fun fromNative(code: Int): EngineStartStatus {
                return entries.firstOrNull { it.nativeCode == code } ?: UNKNOWN
            }
        }
    }
    private external fun nativeStop()
    private external fun nativeDestroy()
    private external fun nativeEnsureEngine()
}
