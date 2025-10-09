import UIKit

/// Handles scene-based lifecycle events for the TunePlay app.
/// iOS is moving toward requiring scene adoption, so we construct the
/// application window and bootstrap React Native here instead of in the
/// application delegate.
@available(iOS 13.0, *)
@objc(SceneDelegate)
class SceneDelegate: UIResponder, UIWindowSceneDelegate {
  var window: UIWindow?

  func scene(
    _ scene: UIScene,
    willConnectTo session: UISceneSession,
    options connectionOptions: UIScene.ConnectionOptions
  ) {
    guard let windowScene = scene as? UIWindowScene else {
      return
    }

    let window = UIWindow(windowScene: windowScene)
    let placeholderViewController = UIViewController()
    placeholderViewController.view.backgroundColor = .systemBackground
    window.rootViewController = placeholderViewController
    let appDelegate = UIApplication.shared.delegate as? AppDelegate
    let launchOptions = appDelegate?.initialLaunchOptions

    if let factory = appDelegate?.reactNativeFactory {
      factory.startReactNative(
        withModuleName: "main",
        in: window,
        launchOptions: launchOptions
      )
    }

    // Ensure the window is visible even if the React Native bootstrap
    // path changes or fails. This avoids presenting a blank screen.
    window.makeKeyAndVisible()
    self.window = window
  }
}
