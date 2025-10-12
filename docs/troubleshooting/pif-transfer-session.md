# Unable to Initiate PIF Transfer Session

When Xcode surfaces the error below during scheme builds it is refusing to
launch the build because a previous helper session never shut down:

```
Could not compute dependency graph: MsgHandlingError(message:
"unable to initiate PIF transfer session (operation in progress?)")
```

PIF stands for *Project Interchange Format*. Xcode spawns a background build
service (`XcodeBuildServiceHub`) that speaks the PIF protocol whenever you kick
off `xcodebuild`. If the service crashes or the Mac goes to sleep mid-build, the
helper stays alive and claims there is already a transfer session in progress.
Every subsequent build fails with the message above until the zombie service is
terminated.

## Quick remediation

1. Quit Xcode to prevent it from respawning the helper immediately.
2. Run the repository helper script:

   ```bash
   npm run ios:reset:pif
   ```

   The script performs three tasks:

   * Terminates any orphaned `XcodeBuildService*` processes.
   * Clears the `~/Library/Developer/Xcode/PIFCache` directory and the
     BuildService cache inside DerivedData.
   * Restarts the build service hub so the next `xcodebuild` invocation starts
     cleanly.

3. Reopen Xcode or rerun your `xcodebuild` command.

If the build succeeds you are done. The cleanup is idempotent and safe to rerun
whenever the error reappears.

## When the error persists

Occasionally the build service hub relaunches before the caches are cleared.
Repeat the steps above and add a short delay between quitting Xcode and running
`npm run ios:reset:pif`. If the issue still reproduces:

* Remove the entire DerivedData directory:
  ```bash
  rm -rf ~/Library/Developer/Xcode/DerivedData
  ```
* Fall back to the full cache reset workflow:
  ```bash
  npm run ios:reset
  ```
* Reboot the Mac if the helper refuses to die even after the full reset.

Document each occurrence in the release notes so we can track whether a specific
Xcode version or macOS update regresses the build service behaviour.
