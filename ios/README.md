# iOS Native Project

Run `npm run ios:bootstrap` (or `npx react-native run-ios --installPods --no-packager`) to generate the native Xcode project if it is not already present.

After generation, duplicate `ios/Firebase/GoogleService-Info.plist.example` to
`ios/Firebase/GoogleService-Info.plist` and populate it with the iOS Firebase credentials
before opening `TunePlayZeroTouch.xcworkspace` in Xcode.
