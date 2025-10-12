#!/usr/bin/env bash
# -----------------------------------------------------------------------------
# xcodebuild-arm64.sh
# -----------------------------------------------------------------------------
# Wrapper around xcodebuild that guarantees invocations run under an arm64
# process on Apple Silicon machines. This avoids accidental Rosetta shells that
# can force simulator builds to use x86_64 slices, slowing down compilation and
# introducing mismatched architecture issues.
# -----------------------------------------------------------------------------

set -euo pipefail

exec arch -arm64 xcodebuild "$@"
