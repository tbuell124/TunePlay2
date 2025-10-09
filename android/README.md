# Android Native Project

The repository now contains the baseline Android scaffolding required to boot
React Native and the custom TunePlay audio engine. The project still expects you
to run `npx react-native run-android` (or `npx expo prebuild --platform android`)
so that Gradle files, Native Module autolinking output, and the `android/gradle`
directory are generated. The committed sources focus on wiring the native audio
engine and mandatory configuration files that are easy to miss when scaffolding
manually.

## Required manual steps after generating the project

1. **Copy Firebase configuration** – Duplicate `android/app/google-services.json.example`
   to `android/app/google-services.json` and populate it with the Firebase
   credentials for the production app.
2. **Review `AndroidManifest.xml`** – The committed manifest already declares
   the microphone permission, low-latency audio feature flags, and AdMob /
   Crashlytics metadata. Replace the sample `admob_app_id` string in
   `res/values/strings.xml` with your production identifier when you are ready
   to ship.
3. **Enable Oboe + CMake integration** – Update `android/app/build.gradle` to
   enable Prefab, configure the CMake project in `src/main/jni`, and add the
   `com.google.oboe:oboe:1.8.1` dependency as shown below.
4. **Verify native module registration** – `MainApplication` now registers
   `TunePlayAudioPackage` alongside the other autolinked packages. If additional
   native dependencies are added in the future, make sure they are included in
   the package list.
5. **Generate launcher assets as needed** – The repository ships with a simple
   vector-based launcher foreground icon to unblock builds. Replace it with your
   production artwork before release.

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

## Native audio engine wiring

The Android tuner uses an AAudio/Oboe data path implemented in
`android/app/src/main/jni`. With the manifest, `MainActivity`, and
`MainApplication` in place the remaining setup consists of generating the
standard React Native Gradle files and building the JNI shared library. The JNI
layer installs the shared `PitchEngine` host object and streams microphone
samples through a low-latency Oboe callback so the JavaScript layer can consume
pitch frames cross-platform.
