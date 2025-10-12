# Clang Segmentation Fault During iOS Builds

When `clang` or `swiftc` segfaults with `Segmentation fault: 11` during our
TunePlay iOS builds, follow this runbook to identify the failing source file and
stabilise the toolchain.

## 1. Capture the failing compiler invocation

```bash
set -o pipefail && xcodebuild \
  -workspace ios/TunePlayZeroTouch.xcworkspace \
  -scheme TunePlayZeroTouch \
  -configuration Debug \
  -sdk iphonesimulator \
  -destination 'platform=iOS Simulator,name=iPhone 15' \
  -showBuildTimingSummary \
  -verbose | tee build.log

grep -nE "clang.*failed|Segmentation fault|CompileC|CompileSwift" build.log | tail -n 30
```

> ❗️ **Why no `-arch arm64` flag?** When you specify a Simulator destination,
> Xcode automatically constrains the build to the matching architecture (arm64
> on Apple Silicon hosts). Passing `-arch arm64` as well causes
> `destination implies architecture, architecture must not also be
> specified.` If you need a generic destination instead of a named device,
> swap the `-destination` line for
> `-destination 'generic/platform=iOS Simulator'`, optionally adding
> `,OS=<version>` to pin the runtime.

The `grep` output shows the exact source file that crashed the compiler. Use
that context to decide whether the crash happened in Swift or C/C++ code.

## 2. If Swift is crashing

1. Clear caches:
   ```bash
   rm -rf ~/Library/Developer/Xcode/DerivedData/*
   rm -rf ~/Library/Developer/Xcode/ModuleCache.noindex/*
   rm -rf ~/Library/Caches/com.apple.dt.Xcode/*
   ```
2. Lower Debug optimisation in Xcode (Project → Build Settings):
   * Swift Compiler – Code Generation → **Optimization Level (Debug)**: `-Onone`
   * **Build Active Architecture Only (Debug)**: `Yes`
   * Swift Compiler – Code Generation → **Swift Compilation Mode (Debug)**: `Incremental`
3. Rebuild. If the crash only reproduces for Release, temporarily use `-O` and
   disable Whole Module Optimisation.

## 3. If C/C++/Objective-C++ is crashing

1. Refresh pods so generated module maps are up-to-date:
   ```bash
   cd ios
   pod deintegrate
   pod install
   cd ..
   ```
2. Disable optimisation for the problematic file only:
   * Xcode → TARGETS → Build Phases → Compile Sources.
   * Double-click the **Compiler Flags** column for the crashing file.
   * Add `-O0 -g` and rebuild.
3. Apply safer defaults at the target level:
   * **C++ Language Dialect**: `C++17` (or `GNU++17`).
   * **C++ Standard Library**: `libc++`.
   * Other C++ Flags (Debug): add `-fno-strict-aliasing` if template-heavy code.
4. Revert any aggressive optimisation flags (e.g. `-Ofast`, `-ffast-math`).

## 4. Reset caches and tooling automatically

Run the helper script we maintain in this repository. It performs the cache
clearing, pod reinstall, Watchman reset, and npm reinstall steps automatically:

```bash
npm run ios:reset
```

That command executes [`scripts/reset-ios-build.sh`](../../scripts/reset-ios-build.sh),
which performs the following actions:

1. Remove Xcode derived data, module caches, and other cached artefacts.
2. Deintegrate and reinstall CocoaPods.
3. Delete Watchman watches if Watchman is installed.
4. Reinstall JavaScript dependencies with `npm ci`.

After the script completes, reopen Xcode and rebuild.

## 5. Long-term hardening

* Add `ios/Config/Debug.xcconfig` and `ios/Config/Release.xcconfig` with stable
  C++17/libc++ defaults and assign them under **Project → Info → Configurations**.
* Prefer `-O` instead of `-Ofast` for Release builds.
* Keep the per-file `-O0 -g` override in Xcode as a safety net for problematic
  sources.

## 6. If the crash persists

* Copy the full `clang++` command from `build.log` and run it manually to
  isolate the failing template instantiation.
* Comment out sections of the problematic file until the crash disappears, then
  apply a targeted `-O0` override or refactor the template code.
* Share the reproduction with Apple if it turns out to be a compiler bug.
