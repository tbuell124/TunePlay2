# "No Script URL provided" Troubleshooting

The error message

```
No Script URL provided. Make sure the packager is running or you have embedded JS bundle in your application bundle.
unsanitizedscriptURLString = (null)
```

means that the iOS build could not locate a JavaScript bundle to execute. In
release builds the bundle should be generated automatically by the Xcode "Bundle
React Native code and images" phase. When that phase cannot run the
`react-native config` command, Metro exits early and the bundle is never
produced.

## Resolution

We ship a lightweight replacement for the `react-native config` command in
`scripts/react-native-config.js`. Xcode reads this path from `ios/.xcode.env`
and uses it whenever it bundles the app. Make sure the following steps are true
when archiving or running on device:

1. Install JavaScript dependencies: `npm install`.
2. Install CocoaPods in the `ios` directory: `cd ios && pod install`.
3. Build from Xcode or via `expo run:ios`. The bundle step will now execute the
   local config shim and generate `main.jsbundle` automatically.

If you still see the error after those steps, verify that the `main.jsbundle`
file exists inside the built `.app` bundle (`Products/Release-iphoneos`).
