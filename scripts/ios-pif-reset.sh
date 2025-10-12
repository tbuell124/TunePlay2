#!/usr/bin/env bash
# -----------------------------------------------------------------------------
# ios-pif-reset.sh
# -----------------------------------------------------------------------------
# This script performs a deterministic cleanup of Xcode's Project Information
# (PIF) and Swift Package Manager metadata to recover from the "unable to
# initiate PIF transfer session" error that can occur during
# ComputePackagePrebuildTargetDependencyGraph.  It matches the manual recovery
# steps recommended by the team and ensures that every cache location—user,
# workspace, Pods—is reset before recreating CocoaPods and resolving packages.
# -----------------------------------------------------------------------------

set -euo pipefail
set -x
trap 'echo "[ios-pif-reset] ❌ failed at line $LINENO" >&2' ERR

# Ensure we always run from the repository root so that relative paths resolve
# correctly regardless of the caller's working directory.
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")"/.. && pwd)"
cd "$REPO_ROOT"

# Helper that mirrors the user's instructions: execute a command and echo a
# header so that the output is easy to scan when invoked from CI or locally.
run_step() {
  local step="$1"
  shift
  printf '\n[ios-pif-reset] %s\n' "$step" >&2
  "$@"
}

# 0) Stop anything that could hold PIF ------------------------------------------------
run_step "Stopping Simulator and lingering Xcode processes" bash -c '
  xcrun simctl shutdown all 2>/dev/null || true
  killall Simulator 2>/dev/null || true
  pkill -f xcodebuild 2>/dev/null || true
  pkill -f "swift-package" 2>/dev/null || true
  pkill -f "XCRemoteSwiftPackageReference" 2>/dev/null || true
  pkill -f "swift-frontend" 2>/dev/null || true
  pkill -f "SourceKitService" 2>/dev/null || true
'

# 1) Nuke caches ---------------------------------------------------------------------
run_step "Removing Xcode caches" bash -c '
  find ~/Library/Developer/Xcode/DerivedData -mindepth 1 -maxdepth 1 -exec rm -rf {} +
  find ~/Library/Developer/Xcode/ModuleCache.noindex -mindepth 1 -maxdepth 1 -exec rm -rf {} +
  find ~/Library/Caches/com.apple.dt.Xcode -mindepth 1 -maxdepth 1 -exec rm -rf {} +
'

# 2) SwiftPM user caches -------------------------------------------------------------
run_step "Removing user SwiftPM caches" bash -c '
  rm -rf ~/Library/Caches/org.swift.swiftpm ~/.swiftpm
'

# 3) Repo-level SPM metadata ---------------------------------------------------------
run_step "Removing repository SwiftPM metadata" bash -c '
  rm -rf ios/SourcePackages ios/Package.resolved 2>/dev/null || true
  rm -rf ios/TunePlayZeroTouch.xcworkspace/xcshareddata/swiftpm 2>/dev/null || true
  rm -rf ios/TunePlayZeroTouch.xcworkspace/xcuserdata 2>/dev/null || true
  rm -rf ios/TunePlayZeroTouch.xcodeproj/project.xcworkspace/xcshareddata/swiftpm 2>/dev/null || true
  rm -rf ios/TunePlayZeroTouch.xcodeproj/project.xcworkspace/xcuserdata 2>/dev/null || true
  rm -rf ios/Pods/SourcePackages 2>/dev/null || true
  rm -rf ios/Pods/Pods.xcodeproj/project.xcworkspace/xcshareddata/swiftpm 2>/dev/null || true
  rm -rf ios/Pods/Pods.xcodeproj/project.xcworkspace/xcuserdata 2>/dev/null || true
'

# 4) Recreate Pods cleanly -----------------------------------------------------------
run_step "Recreating CocoaPods workspace" bash -c '
  cd ios
  pod deintegrate
  pod repo update
  pod install
'

# 5) Pre-resolve packages ------------------------------------------------------------
run_step "Resolving Swift package dependencies" xcodebuild \
  -workspace ios/TunePlayZeroTouch.xcworkspace \
  -scheme TunePlayZeroTouch \
  -resolvePackageDependencies -quiet

# 6) Serialized clean/build ----------------------------------------------------------
run_step "Running serialized simulator clean/build" xcodebuild \
  -workspace ios/TunePlayZeroTouch.xcworkspace \
  -scheme TunePlayZeroTouch \
  -configuration Debug \
  -sdk iphonesimulator \
  -destination 'generic/platform=iOS Simulator' \
  -jobs 1 \
  clean build

run_step "Inspecting simulator arch configuration" bash -c '
  xcodebuild -workspace ios/TunePlayZeroTouch.xcworkspace \
    -scheme TunePlayZeroTouch \
    -sdk iphonesimulator \
    -showBuildSettings | egrep "TARGET_NAME|ARCHS\\[sdk=iphonesimulator\\*\\]|EXCLUDED_ARCHS\\[sdk=iphonesimulator\\*\\]"
'

printf '\n[ios-pif-reset] Completed successfully.\n' >&2

