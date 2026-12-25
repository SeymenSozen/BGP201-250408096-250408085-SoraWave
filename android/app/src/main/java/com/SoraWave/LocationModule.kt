package com.SoraWave

import android.annotation.SuppressLint
import android.content.Context
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

/** Yaklaşık konumu bir kez okur. İzin JS tarafında istenir. */
class LocationModule(private val context: ReactApplicationContext) :
    ReactContextBaseJavaModule(context) {

  override fun getName() = NAME

  @SuppressLint("MissingPermission")
  @ReactMethod
  fun getCurrent(promise: Promise) {
    val manager = context.getSystemService(Context.LOCATION_SERVICE) as LocationManager
    val providers = manager.getProviders(true).filter { it != LocationManager.PASSIVE_PROVIDER }

    val recent =
        manager.allProviders
            .mapNotNull { provider -> quietly { manager.getLastKnownLocation(provider) } }
            .filter { System.currentTimeMillis() - it.time < RECENT_MS }
            .maxByOrNull { it.time }
    if (recent != null) {
      promise.resolve(toMap(recent))
      return
    }

    val handler = Handler(Looper.getMainLooper())
    var done = false
    lateinit var listener: LocationListener
    fun finish(location: Location?) {
      if (done) return
      done = true
      handler.removeCallbacksAndMessages(null)
      quietly { manager.removeUpdates(listener) }
      if (location != null) promise.resolve(toMap(location))
      else promise.reject("konum", "Konumun alınamadı. Telefonun konum ayarının açık olduğunu kontrol et.")
    }
    // Eski Android sürümleri bütün yöntemlerin tanımlı olmasını ister.
    listener =
        object : LocationListener {
          override fun onLocationChanged(location: Location) = finish(location)

          override fun onProviderEnabled(provider: String) = Unit

          override fun onProviderDisabled(provider: String) = Unit

          @Deprecated("Android 10 öncesi için")
          override fun onStatusChanged(provider: String?, status: Int, extras: Bundle?) = Unit
        }

    // Tüm kayıt ve sonuçlar ana iş parçacığında olur; "done" yarışa girmez.
    handler.post {
      val started =
          providers.count { provider ->
            quietly {
              manager.requestLocationUpdates(provider, 0L, 0f, listener, Looper.getMainLooper())
              true
            } == true
          }
      if (started == 0) finish(null) else handler.postDelayed({ finish(null) }, TIMEOUT_MS)
    }
  }

  private fun toMap(location: Location) =
      Arguments.createMap().apply {
        putDouble("lat", location.latitude)
        putDouble("lon", location.longitude)
      }

  // Yaklaşık izin bazı sağlayıcılara yetmez; o sağlayıcı atlanır.
  private fun <T> quietly(block: () -> T?): T? =
      try {
        block()
      } catch (_: SecurityException) {
        null
      } catch (_: IllegalArgumentException) {
        null
      }

  companion object {
    const val NAME = "SoraLocation"
    private const val RECENT_MS = 60 * 60 * 1000L
    private const val TIMEOUT_MS = 15_000L
  }
}
