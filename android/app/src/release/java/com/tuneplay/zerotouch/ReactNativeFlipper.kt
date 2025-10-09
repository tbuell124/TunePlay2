package com.tuneplay.zerotouch

import android.content.Context
import com.facebook.react.ReactInstanceManager

/**
 * No-op Flipper initializer for release builds.
 */
object ReactNativeFlipper {
    @Suppress("UNUSED_PARAMETER")
    fun initializeFlipper(context: Context, reactInstanceManager: ReactInstanceManager?) = Unit
}
