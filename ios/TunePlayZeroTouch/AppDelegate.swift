import Expo
import React
import ReactAppDependencyProvider
import UIKit

@UIApplicationMain
public class AppDelegate: ExpoAppDelegate {
  var reactNativeDelegate: ExpoReactNativeFactoryDelegate?
  var reactNativeFactory: RCTReactNativeFactory?
  var initialLaunchOptions: [UIApplication.LaunchOptionsKey: Any]?

  public override func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
  ) -> Bool {
    let delegate = ReactNativeDelegate()
    let factory = ExpoReactNativeFactory(delegate: delegate)
    delegate.dependencyProvider = RCTAppDependencyProvider()

    reactNativeDelegate = delegate
    reactNativeFactory = factory
    initialLaunchOptions = launchOptions
    bindReactNativeFactory(factory)

    return super.application(application, didFinishLaunchingWithOptions: launchOptions)
  }

  /// iOS 18.4+ warns (and will eventually assert) if the process does not
  /// adopt the UIScene lifecycle. Expo's `ExpoAppDelegate` does not provide a
  /// default implementation, so we hand the system an explicit scene
  /// configuration that uses our `SceneDelegate`.
  @available(iOS 13.0, *)
  public func application(
    _ application: UIApplication,
    configurationForConnecting connectingSceneSession: UISceneSession,
    options: UIScene.ConnectionOptions
  ) -> UISceneConfiguration {
    let configuration = UISceneConfiguration(
      name: "Default Configuration",
      sessionRole: connectingSceneSession.role
    )
    if let sceneDelegateClass = NSClassFromString("TunePlayZeroTouch.SceneDelegate") ??
      NSClassFromString("SceneDelegate")
    {
      configuration.delegateClass = sceneDelegateClass
    }
    configuration.storyboard = nil

    return configuration
  }

  @available(iOS 13.0, *)
  public func application(
    _ application: UIApplication,
    didDiscardSceneSessions sceneSessions: Set<UISceneSession>
  ) {
    // ExpoAppDelegate currently does not override this method, so there is no
    // superclass implementation to invoke. Leaving an explicit body makes the
    // lifecycle hook available for future work without triggering warnings.
  }

  // Linking API
  public override func application(
    _ app: UIApplication,
    open url: URL,
    options: [UIApplication.OpenURLOptionsKey: Any] = [:]
  ) -> Bool {
    return super.application(app, open: url, options: options) || RCTLinkingManager.application(app, open: url, options: options)
  }

  // Universal Links
  public override func application(
    _ application: UIApplication,
    continue userActivity: NSUserActivity,
    restorationHandler: @escaping ([UIUserActivityRestoring]?) -> Void
  ) -> Bool {
    let result = RCTLinkingManager.application(application, continue: userActivity, restorationHandler: restorationHandler)
    return super.application(application, continue: userActivity, restorationHandler: restorationHandler) || result
  }
}

class ReactNativeDelegate: ExpoReactNativeFactoryDelegate {
  // Extension point for config-plugins

  override func sourceURL(for bridge: RCTBridge) -> URL? {
    // needed to return the correct URL for expo-dev-client.
    bridge.bundleURL ?? bundleURL()
  }

  override func bundleURL() -> URL? {
#if DEBUG
    // Point Metro to the standard React Native entry file so the app can boot
    // without depending on Expo's transient virtual entry file. This keeps the
    // development client working even after adding native assets like images
    // or plist resources.
    let metroURL = RCTBundleURLProvider.sharedSettings().jsBundleURL(forBundleRoot: "index")
    let packagedURL = packagedJavaScriptURL()
    let preferMetro = ProcessInfo.processInfo.environment["TUNEPLAY_USE_METRO"] == "1"

    if preferMetro, let metroURL, isMetroReachable(metroURL) {
      return metroURL
    }

    if let packagedURL {
      if preferMetro {
        NSLog("[TunePlay] Metro requested but unreachable; falling back to packaged bundle")
      } else if let metroURL, isMetroReachable(metroURL) {
        NSLog("[TunePlay] Using packaged bundle by default; set TUNEPLAY_USE_METRO=1 to prefer Metro")
      }
      return packagedURL
    }

    if let metroURL, isMetroReachable(metroURL) {
      return metroURL
    }

    if let metroURL {
      NSLog("[TunePlay] Unable to locate packaged JS bundle and Metro is unreachable")
      return metroURL
    }

    return nil
#else
    return packagedJavaScriptURL()
#endif
  }

  /// Returns the packaged `main.jsbundle` produced by the "Bundle React Native
  /// code and images" build phase.
  private func packagedJavaScriptURL() -> URL? {
    Bundle.main.url(forResource: "main", withExtension: "jsbundle")
  }

  /// Performs a quick reachability probe against the Metro status endpoint to
  /// determine whether the development server is available.
  private func isMetroReachable(_ bundleURL: URL) -> Bool {
    guard let statusURL = metroStatusURL(from: bundleURL) else {
      return false
    }

    let semaphore = DispatchSemaphore(value: 0)
    var isReachable = false

    let configuration = URLSessionConfiguration.ephemeral
    configuration.timeoutIntervalForRequest = 0.3
    configuration.timeoutIntervalForResource = 0.3

    let session = URLSession(configuration: configuration)
    let task = session.dataTask(with: statusURL) { _, response, _ in
      if let httpResponse = response as? HTTPURLResponse, httpResponse.statusCode == 200 {
        isReachable = true
      }
      semaphore.signal()
    }

    task.resume()

    let waitResult = semaphore.wait(timeout: .now() + .milliseconds(500))
    if waitResult == .timedOut {
      task.cancel()
    }

    session.invalidateAndCancel()
    return isReachable
  }

  /// Converts the Metro bundle URL into its `/status` endpoint so we can probe
  /// the development server without downloading the entire bundle.
  private func metroStatusURL(from bundleURL: URL) -> URL? {
    guard var components = URLComponents(url: bundleURL, resolvingAgainstBaseURL: false) else {
      return nil
    }

    components.path = "/status"
    components.query = nil
    components.fragment = nil
    return components.url
  }
}
