#!/usr/bin/env bash
# reset-ios-build.sh -- Resets local caches and dependencies for iOS builds.
#
# This script mirrors the manual troubleshooting steps we follow when clang or
# swiftc start segfaulting during TunePlay builds. It aggressively clears Xcode
# caches, reinstalls CocoaPods, and refreshes node modules so that the next build
# runs with a clean slate.

set -euo pipefail

# Ensure we always run from repo root regardless of invocation path.
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
cd "${REPO_ROOT}"

# Clear all derived data, module caches, and Xcode caches. These are common
# causes of compiler crashes when stale modules are reused.
rm -rf ~/Library/Developer/Xcode/DerivedData/*
rm -rf ~/Library/Developer/Xcode/ModuleCache.noindex/*
rm -rf ~/Library/Caches/com.apple.dt.Xcode/*

# Reinstall CocoaPods dependencies to refresh generated headers and module maps.
(
  cd ios
  pod deintegrate
  pod install
)

# Shut down any watchman file watchers that might hold on to stale caches.
if command -v watchman >/dev/null 2>&1; then
  watchman watch-del-all || true
fi

# Reinstall JavaScript dependencies so Metro and react-native pick up fresh
# artifacts. Using npm ci ensures lockfile fidelity.
rm -rf node_modules
npm ci

echo "iOS caches have been reset. Reopen Xcode and rebuild the project."
