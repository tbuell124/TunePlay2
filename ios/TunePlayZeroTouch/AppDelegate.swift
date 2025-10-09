import Expo
import Network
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
  public override func application(
    _ application: UIApplication,
    configurationForConnecting connectingSceneSession: UISceneSession,
    options: UIScene.ConnectionOptions
  ) -> UISceneConfiguration {
    let configuration = UISceneConfiguration(
      name: "Default Configuration",
      sessionRole: connectingSceneSession.role
    )
    configuration.delegateClass = SceneDelegate.self
    configuration.storyboard = nil

    return configuration
  }

  @available(iOS 13.0, *)
  public override func application(
    _ application: UIApplication,
    didDiscardSceneSessions sceneSessions: Set<UISceneSession>
  ) {
    super.application(application, didDiscardSceneSessions: sceneSessions)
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
    if shouldAttemptToUseMetro(),
      let metroURL = RCTBundleURLProvider.sharedSettings().jsBundleURL(forBundleRoot: "index"),
      isMetroReachable(at: metroURL)
    {
      // Prefer the developer Metro server when it is reachable so that live
      // reload and other development workflows continue to function.
      return metroURL
    }

    // Fall back to the packaged bundle when the Metro server is not available
    // so the debug build still launches without requiring the local network.
    if let bundledURL = Bundle.main.url(forResource: "main", withExtension: "jsbundle") {
      return bundledURL
    }

    // As a final fallback, return the Metro URL so failures remain obvious
    // during development in the rare case the bundled resource is missing.
    return RCTBundleURLProvider.sharedSettings().jsBundleURL(forBundleRoot: "index")
#else
    return Bundle.main.url(forResource: "main", withExtension: "jsbundle")
#endif
  }

#if DEBUG
  /// Determines whether we should even attempt to connect to the Metro
  /// development server. Developers can force-enable Metro by passing the
  /// `--use-metro` launch argument or `USE_METRO=1` environment variable.
  private func shouldAttemptToUseMetro() -> Bool {
    let arguments = ProcessInfo.processInfo.arguments
    let environment = ProcessInfo.processInfo.environment

    if arguments.contains("--use-metro") || environment["USE_METRO"] == "1" {
      return true
    }

    if arguments.contains("--no-metro") || environment["USE_METRO"] == "0" {
      return false
    }

    return true
  }

  /// Performs a lightweight TCP reachability probe so we can gracefully fall
  /// back to the packaged JavaScript bundle when Metro is not accessible.
  private func isMetroReachable(at url: URL) -> Bool {
    guard
      let host = url.host,
      let portValue = url.port ?? URLComponents(url: url, resolvingAgainstBaseURL: false)?.port,
      let port = NWEndpoint.Port(rawValue: UInt16(portValue))
    else {
      return false
    }

    let semaphore = DispatchSemaphore(value: 0)
    var reachable = false
    let connection = NWConnection(host: NWEndpoint.Host(host), port: port, using: .tcp)

    connection.stateUpdateHandler = { state in
      switch state {
      case .ready:
        reachable = true
        semaphore.signal()
      case .failed, .cancelled:
        semaphore.signal()
      default:
        break
      }
    }

    connection.start(queue: DispatchQueue.global(qos: .utility))

    let timeoutResult = semaphore.wait(timeout: .now() + .milliseconds(500))
    connection.cancel()

    return reachable && timeoutResult == .success
  }
#endif
}
