package com.tuneplay.zerotouch

import android.content.Intent
import android.os.Bundle
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint
import com.facebook.react.defaults.DefaultReactActivityDelegate
import expo.modules.ApplicationLifecycleDispatcher
import expo.modules.ReactActivityDelegateWrapper

/**
 * Main React Native activity that bootstraps the JavaScript runtime.
 *
 * The delegate is wrapped by Expo so that autolinked Expo modules can hook into
 * the lifecycle. Using [DefaultReactActivityDelegate] keeps the configuration in
 * sync with the React Native template, including Fabric toggles driven by
 * BuildConfig flags.
 */
class MainActivity : ReactActivity() {
    override fun getMainComponentName(): String = "main"

    override fun createReactActivityDelegate(): ReactActivityDelegate {
        return ReactActivityDelegateWrapper(
            this,
            BuildConfig.IS_NEW_ARCHITECTURE_ENABLED,
            DefaultReactActivityDelegate(
                this,
                mainComponentName,
                DefaultNewArchitectureEntryPoint.getFabricEnabled(),
            ),
        )
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(null)
        ApplicationLifecycleDispatcher.onActivityCreate(this, savedInstanceState)
    }

    override fun onResume() {
        super.onResume()
        ApplicationLifecycleDispatcher.onActivityResume(this)
    }

    override fun onPause() {
        ApplicationLifecycleDispatcher.onActivityPause(this)
        super.onPause()
    }

    override fun onStop() {
        ApplicationLifecycleDispatcher.onActivityStop(this)
        super.onStop()
    }

    override fun onDestroy() {
        ApplicationLifecycleDispatcher.onActivityDestroy(this)
        super.onDestroy()
    }

    override fun onNewIntent(intent: Intent?) {
        super.onNewIntent(intent)
        ApplicationLifecycleDispatcher.onActivityNewIntent(this, intent)
    }
}
