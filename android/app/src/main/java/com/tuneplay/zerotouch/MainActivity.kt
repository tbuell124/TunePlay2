package com.tuneplay.zerotouch

import android.os.Bundle
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.ReactRootView

/**
 * Primary React Native activity used to launch the tuner UI.
 *
 * The delegate toggles Fabric/Concurrent rendering based on the Gradle generated build config so the
 * same binary supports both the classic architecture and the New Architecture without code changes.
 */
class MainActivity : ReactActivity() {

    override fun getMainComponentName(): String = "TunePlayZeroTouch"

    override fun createReactActivityDelegate(): ReactActivityDelegate =
        object : ReactActivityDelegate(this, mainComponentName) {
            override fun createRootView(): ReactRootView =
                ReactRootView(context).apply {
                    // Enable Fabric when the new architecture flag is flipped on.
                    isFabric = BuildConfig.IS_NEW_ARCHITECTURE_ENABLED
                }

            override fun isConcurrentRootEnabled(): Boolean = BuildConfig.IS_NEW_ARCHITECTURE_ENABLED
        }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(null)
    }
}
