# Icon Export Pipeline

1. Open the Figma file **TunePlay Identity/Icon Grid**.
2. Use the export preset `AppIcon-1024` to generate PNG and SVG variants.
3. Commit the SVG (`assets/icon/app-icon.svg`) and attach the 1024×1024 PNG to the App Store Connect record during submission.
4. Android adaptive icon layers are exported via the `AdaptiveForeground` and `AdaptiveBackground` slices, which map to `assets/icon/adaptive-foreground.svg` and `assets/icon/adaptive-background.svg`.
5. Archive exported PNGs in the private `TunePlay Drive → Releases → Store Collateral` folder.
