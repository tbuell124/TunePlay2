package com.tuneplay.zerotouch

import android.content.Context
import com.facebook.flipper.android.AndroidFlipperClient
import com.facebook.flipper.android.utils.FlipperUtils
import com.facebook.flipper.plugins.inspector.DescriptorMapping
import com.facebook.flipper.plugins.inspector.InspectorFlipperPlugin
import com.facebook.react.ReactInstanceManager

/**
 * Debug-only initialization of Flipper tooling to mirror the default RN template behaviour.
 */
object ReactNativeFlipper {
    fun initializeFlipper(context: Context, reactInstanceManager: ReactInstanceManager?) {
        if (!FlipperUtils.shouldEnableFlipper(context)) {
            return
        }
        // Keep a reference to the instance manager to mirror the signature from the RN template.
        reactInstanceManager?.let { /* Additional plugins can hook into this instance manager. */ }
        AndroidFlipperClient.getInstance(context).apply {
            addPlugin(InspectorFlipperPlugin(context, DescriptorMapping.withDefaults()))
            start()
        }
    }
}
