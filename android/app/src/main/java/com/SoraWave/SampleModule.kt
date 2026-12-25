package com.SoraWave

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.media.MediaMetadataRetriever
import android.media.MediaPlayer
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.provider.OpenableColumns
import android.util.Base64
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.BaseActivityEventListener
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.io.File
import java.util.concurrent.Executors

/** Şarkı seçme, kısa örneğe dönüştürme ve örneği çalma. */
class SampleModule(private val context: ReactApplicationContext) :
    ReactContextBaseJavaModule(context) {

  private val worker = Executors.newSingleThreadExecutor()
  private val main = Handler(Looper.getMainLooper())
  private val audio = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
  private var pickPromise: Promise? = null

  // Yalnızca ana iş parçacığında kullanılır.
  private var player: MediaPlayer? = null
  private var playPromise: Promise? = null
  private var focus: AudioFocusRequest? = null

  private val pickListener =
      object : BaseActivityEventListener() {
        override fun onActivityResult(
            activity: Activity,
            requestCode: Int,
            resultCode: Int,
            data: Intent?,
        ) {
          if (requestCode != PICK_REQUEST) return
          val promise = pickPromise ?: return
          pickPromise = null
          val uri = data?.data
          if (resultCode != Activity.RESULT_OK || uri == null) promise.resolve(null)
          else worker.execute { describe(uri, promise) }
        }
      }

  init {
    context.addActivityEventListener(pickListener)
  }

  override fun getName() = NAME

  @ReactMethod
  fun pickSong(promise: Promise) {
    val activity = context.currentActivity
    if (activity == null || pickPromise != null) {
      promise.reject("ses", "Dosya seçici açılamadı.")
      return
    }
    pickPromise = promise
    try {
      activity.startActivityForResult(
          Intent(Intent.ACTION_GET_CONTENT).setType("audio/*").addCategory(Intent.CATEGORY_OPENABLE),
          PICK_REQUEST)
    } catch (e: Exception) {
      pickPromise = null
      promise.reject("ses", "Dosya seçici açılamadı.", e)
    }
  }

  private fun describe(uri: Uri, promise: Promise) {
    val retriever = MediaMetadataRetriever()
    try {
      retriever.setDataSource(context, uri)
      val duration =
          retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION)?.toDoubleOrNull()
              ?: 0.0
      val name =
          context.contentResolver
              .query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)
              ?.use { if (it.moveToFirst()) it.getString(0) else null }
      promise.resolve(
          Arguments.createMap().apply {
            putString("uri", uri.toString())
            putString("name", (name ?: "").substringBeforeLast('.'))
            putDouble("durationMs", duration)
          })
    } catch (e: Exception) {
      promise.reject("ses", "Bu dosya okunamadı. MP3 veya M4A dene.", e)
    } finally {
      retriever.release()
    }
  }

  @ReactMethod
  fun makeSample(uri: String, startMs: Double, lengthMs: Double, promise: Promise) {
    worker.execute {
      val file = File.createTempFile("ornek", ".m4a", context.cacheDir)
      try {
        val duration =
            SampleEncoder.encode(
                context, Uri.parse(uri), startMs.toLong(), lengthMs.toLong(), file)
        promise.resolve(
            Arguments.createMap().apply {
              putString("audio", Base64.encodeToString(file.readBytes(), Base64.NO_WRAP))
              putDouble("durationMs", duration.toDouble())
            })
      } catch (e: IllegalArgumentException) {
        promise.reject("ses", e.message ?: "Örnek hazırlanamadı.", e)
      } catch (e: Exception) {
        promise.reject("ses", "Örnek hazırlanamadı. Başka bir dosya dene.", e)
      } finally {
        file.delete()
      }
    }
  }

  @ReactMethod
  fun isCached(key: String, promise: Promise) {
    promise.resolve(cacheFile(key).exists())
  }

  /** Örnek bitince true, durdurulunca false döner. audio boşsa önbellekten çalar. */
  @ReactMethod
  fun play(key: String, audio: String?, promise: Promise) {
    worker.execute {
      val file = cacheFile(key)
      try {
        if (audio != null) {
          file.parentFile?.mkdirs()
          val part = File(file.path + ".part")
          part.writeBytes(Base64.decode(audio, Base64.DEFAULT))
          part.renameTo(file)
        }
        main.post { start(file, promise) }
      } catch (e: Exception) {
        promise.reject("ses", "Örnek çalınamadı.", e)
      }
    }
  }

  @ReactMethod
  fun stop() {
    main.post { finish(false) }
  }

  private fun start(file: File, promise: Promise) {
    finish(false)
    val attributes =
        AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_MEDIA)
            .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
            .build()
    val next = MediaPlayer()
    player = next
    playPromise = promise
    try {
      next.setAudioAttributes(attributes)
      next.setDataSource(file.path)
      next.setOnCompletionListener { finish(true) }
      next.setOnErrorListener { _, _, _ ->
        file.delete()
        finish(false)
        true
      }
      next.prepare()
      requestFocus(attributes)
      next.start()
    } catch (e: Exception) {
      file.delete()
      playPromise = null
      finish(false)
      promise.reject("ses", "Örnek çalınamadı.", e)
    }
  }

  private fun requestFocus(attributes: AudioAttributes) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val request =
        AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
            .setAudioAttributes(attributes)
            .setOnAudioFocusChangeListener(
                { change ->
                  if (change == AudioManager.AUDIOFOCUS_LOSS ||
                      change == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT) finish(false)
                },
                main)
            .build()
    focus = request
    audio.requestAudioFocus(request)
  }

  private fun finish(completed: Boolean) {
    player?.release()
    player = null
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      focus?.let { audio.abandonAudioFocusRequest(it) }
    }
    focus = null
    playPromise?.resolve(completed)
    playPromise = null
  }

  private fun cacheFile(key: String) =
      File(File(context.cacheDir, "ornekler"), key.replace(Regex("[^A-Za-z0-9_-]"), "_") + ".m4a")

  override fun invalidate() {
    main.post { finish(false) }
    worker.shutdown()
    context.removeActivityEventListener(pickListener)
    super.invalidate()
  }

  companion object {
    const val NAME = "SoraSample"
    private const val PICK_REQUEST = 7341
  }
}
