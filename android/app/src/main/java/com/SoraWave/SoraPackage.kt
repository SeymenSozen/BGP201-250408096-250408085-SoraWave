package com.SoraWave

import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider

/** Uygulamanın kendi yerel modülleri: konum ve müzik örnekleri. */
class SoraPackage : BaseReactPackage() {
  override fun getModule(name: String, reactContext: ReactApplicationContext): NativeModule? =
      when (name) {
        LocationModule.NAME -> LocationModule(reactContext)
        SampleModule.NAME -> SampleModule(reactContext)
        else -> null
      }

  override fun getReactModuleInfoProvider() = ReactModuleInfoProvider {
    listOf(LocationModule.NAME, SampleModule.NAME).associateWith {
      ReactModuleInfo(it, it, false, false, false, false)
    }
  }
}
