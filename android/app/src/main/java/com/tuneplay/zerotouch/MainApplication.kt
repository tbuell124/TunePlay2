package com.tuneplay.zerotouch

import android.app.Application
import com.facebook.react.MainReactPackage
import com.facebook.react.ReactApplication
import com.facebook.react.ReactNativeHost
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.JSIModulePackage
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint
import com.facebook.react.defaults.DefaultReactNativeHost
import com.facebook.soloader.SoLoader
import com.horcrux.svg.SvgPackage
import com.mkuczera.RNReactNativeHapticFeedbackPackage
import com.reactnativecommunity.asyncstorage.AsyncStoragePackage
import com.reactnativecommunity.rnpermissions.RNPermissionsPackage
import com.shopify.reactnative.skia.RNSkiaPackage
import com.swmansion.reanimated.ReanimatedJSIModulePackage
import com.swmansion.reanimated.ReanimatedPackage
import com.tuneplayaudio.TunePlayAudioPackage
import expo.modules.ApplicationLifecycleDispatcher
import expo.modules.ReactNativeHostWrapper
import io.invertase.firebase.analytics.ReactNativeFirebaseAnalyticsPackage
import io.invertase.firebase.app.ReactNativeFirebaseAppPackage
import io.invertase.firebase.crashlytics.ReactNativeFirebaseCrashlyticsPackage
import io.invertase.googlemobileads.ReactNativeGoogleMobileAdsPackage

/**
 * Application class responsible for configuring the React Native host.
 *
 * The configuration mirrors the defaults from the React Native 0.81 template
 * while explicitly wiring the custom TunePlay audio engine and other
 * native packages that we rely on at runtime.
 */
class MainApplication : Application(), ReactApplication {

    private val reactNativeHost: ReactNativeHost = ReactNativeHostWrapper(
        this,
        object : DefaultReactNativeHost(this) {
            override fun getPackages(): List<ReactPackage> = buildList {
                add(MainReactPackage())
                add(AsyncStoragePackage())
                add(ReactNativeFirebaseAppPackage())
                add(ReactNativeFirebaseAnalyticsPackage())
                add(ReactNativeFirebaseCrashlyticsPackage())
                add(ReactNativeGoogleMobileAdsPackage())
                add(RNSkiaPackage())
                add(RNReactNativeHapticFeedbackPackage())
                add(RNPermissionsPackage())
                add(ReanimatedPackage())
                add(SvgPackage())
                add(TunePlayAudioPackage())
            }

            override fun getJSIModulePackage(): JSIModulePackage = ReanimatedJSIModulePackage()

            override fun getJSMainModuleName(): String = "index"

            override fun isNewArchEnabled(): Boolean = BuildConfig.IS_NEW_ARCHITECTURE_ENABLED

            override fun isHermesEnabled(): Boolean = BuildConfig.IS_HERMES_ENABLED
        },
    )

    override fun getReactNativeHost(): ReactNativeHost = reactNativeHost

    override fun onCreate() {
        super.onCreate()
        SoLoader.init(this, false)
        if (BuildConfig.IS_NEW_ARCHITECTURE_ENABLED) {
            DefaultNewArchitectureEntryPoint.load()
        }
        ApplicationLifecycleDispatcher.onApplicationCreate(this)
    }

    override fun onTerminate() {
        super.onTerminate()
        ApplicationLifecycleDispatcher.onApplicationTerminate(this)
    }
}
