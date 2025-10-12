# Xcode "Cannot clean Build Folder without an active scheme" Error

This guide documents how to resolve the Xcode alert:

> Cannot clean Build Folder without an active scheme.
> Domain: IDEFoundationErrorDomain
> Recovery Suggestion: Create a new scheme to perform this action.

The TunePlay Zero Touch workspace now includes a shared scheme so that anyone who opens the project will have a selectable build target immediately. If you still encounter the alert, walk through the checklist below.

## 1. Confirm the shared scheme is visible

1. Open `ios/TunePlayZeroTouch.xcworkspace` in Xcode.
2. Choose **Product ▸ Scheme ▸ Manage Schemes…** and make sure **TunePlayZeroTouch** appears with the **Shared** box checked.
3. If the scheme is missing, select **Autocreate Schemes Now** to regenerate it, then re-check **Shared**.

## 2. Select the scheme before cleaning or building

Use the scheme selector next to the **Run** button (⌃⌘R). Pick **TunePlayZeroTouch** and target your connected iPhone or a simulator. After the scheme is active, **Product ▸ Clean Build Folder…** (⇧⌘K) will work normally.

## 3. Reset derived data if the alert persists

Corrupted derived data can prevent Xcode from recognizing schemes:

```bash
rm -rf ~/Library/Developer/Xcode/DerivedData
```

Restart Xcode after deleting the folder, then re-open the workspace and verify the scheme again.

## 4. As a last resort, recreate the scheme manually

1. In Xcode, choose **Product ▸ Scheme ▸ New Scheme…**
2. Select the **TunePlayZeroTouch** target and press **OK**.
3. Return to **Manage Schemes…** and enable **Shared** so the scheme is committed to source control.

After these steps the active scheme will be available and the clean/build workflow will succeed.
