# Android Native Project

Run `npx react-native run-android` to generate the Android project files if this directory is empty.

Once the project exists, copy `android/app/google-services.json.example` to `android/app/google-services.json`
and fill it with the Firebase credentials for the Android app.

## Native audio engine wiring

The Android tuner uses an AAudio/Oboe data path implemented in `android/app/src/main/jni`. After the
React Native project is generated:

1. Enable Prefab + CMake in `android/app/build.gradle` so the native module can consume the Oboe
   package and the shared C++ DSP sources:

   ```gradle
   android {
     buildFeatures {
       prefab true
     }

     defaultConfig {
       externalNativeBuild {
         cmake {
           cppFlags "-std=c++17"
         }
       }
       ndk {
         abiFilters "arm64-v8a", "armeabi-v7a", "x86_64"
       }
     }

     externalNativeBuild {
       cmake {
         path file("src/main/jni/CMakeLists.txt")
       }
     }
   }

   dependencies {
     implementation "com.google.oboe:oboe:1.8.1"
   }
   ```

2. Register `TunePlayAudioPackage` inside `MainApplication` so the bridge can expose the
   `TunePlayAudioModule` to JavaScript:

   ```kotlin
   override fun getPackages(): List<ReactPackage> =
     buildList {
       addAll(super.getPackages())
       add(com.tuneplayaudio.TunePlayAudioPackage())
     }
   ```

3. Ensure the generated project loads the `tuneplayaudio` shared library by calling
   `System.loadLibrary("tuneplayaudio")` (handled inside the module) and requesting microphone
   permission at runtime.

The JNI layer installs the shared `PitchEngine` host object and streams microphone samples through a
low-latency Oboe callback so the JavaScript layer can consume pitch frames cross-platform.
