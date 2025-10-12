#!/usr/bin/env bash
# resolve-xcode-pif.sh -- clears stuck Xcode build service sessions that block
# new PIF (Project Interchange Format) transfers. We see "Could not compute
# dependency graph: MsgHandlingError(message: 'unable to initiate PIF transfer
# session (operation in progress?)')" when stale helper processes keep the
# previous session alive. The script safely terminates those helpers and prunes
# cached state so the next xcodebuild invocation can succeed.

set -euo pipefail

# The remediation only applies to macOS hosts because the Xcode build services
# do not exist on other platforms. Exit early on CI containers (Linux) while
# still reporting success so the script can be wired into npm scripts without
# conditional logic.
if [[ "$(uname)" != "Darwin" ]]; then
  echo "resolve-xcode-pif.sh: skipped (requires macOS)."
  exit 0
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
cd "${REPO_ROOT}"

echo "➤ Terminating stuck Xcode build service helpers…"
# Processes that commonly hold the PIF service open even after builds finish.
# We attempt graceful termination first and fall back to SIGKILL when the
# process refuses to die. Both pkill invocations ignore missing processes so the
# script can be re-run safely.
for pattern in \
  "XcodeBuildService" \
  "com.apple.dt.Xcode.PIFCacheDeleteAppExtension" \
  "xcodebuild -resolvePackageDependencies" \
  "xcodebuild -list"; do
  pkill -f "${pattern}" >/dev/null 2>&1 || true
  pkill -9 -f "${pattern}" >/dev/null 2>&1 || true
done

# Launchctl occasionally respawns helper agents immediately. Unload the
# high-level build service agent so the helpers stay down long enough for us to
# clear caches. This command is idempotent and quietly ignored when the agent is
# not running.
launchctl remove com.apple.dt.XcodeBuildServiceHub 2>/dev/null || true

# Prune the per-user PIF caches that Xcode stores alongside DerivedData. They
# are safe to delete and will be regenerated on the next build.
PIF_CACHE="${HOME}/Library/Developer/Xcode/PIFCache"
if [[ -d "${PIF_CACHE}" ]]; then
  echo "➤ Clearing cached PIF state at ${PIF_CACHE}"
  rm -rf "${PIF_CACHE}"
fi

# Stale DerivedData can also hold references to the old PIF session. Clearing
# the BuildService cache avoids xcodebuild reading partial data from a previous
# run. We avoid touching the entire DerivedData tree to keep the script fast.
BUILD_SERVICE_CACHE="${HOME}/Library/Developer/Xcode/DerivedData/ModuleCache.noindex/BuildServiceCache"
if [[ -d "${BUILD_SERVICE_CACHE}" ]]; then
  echo "➤ Clearing BuildService cache at ${BUILD_SERVICE_CACHE}"
  rm -rf "${BUILD_SERVICE_CACHE}"
fi

echo "➤ Restarting the Xcode build service hub"
launchctl kickstart -k gui/$(id -u)/com.apple.dt.XcodeBuildServiceHub 2>/dev/null || true

echo "✅ Xcode PIF session state cleared. Re-run your xcodebuild command."
