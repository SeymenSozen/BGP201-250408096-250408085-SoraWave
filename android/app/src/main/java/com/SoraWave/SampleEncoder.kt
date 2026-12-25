package com.SoraWave

import android.content.Context
import android.media.AudioFormat
import android.media.MediaCodec
import android.media.MediaCodecInfo
import android.media.MediaExtractor
import android.media.MediaFormat
import android.media.MediaMuxer
import android.net.Uri
import java.io.File
import java.nio.ByteBuffer
import java.nio.ByteOrder

/** Şarkının seçilen bölümünü kısa bir AAC (.m4a) dosyasına dönüştürür. */
object SampleEncoder {
  private const val WAIT_US = 10_000L
  private const val BIT_RATE = 96_000
  private const val FADE_SECONDS = 0.6

  private class Pcm(val data: ByteArray, val rate: Int, val channels: Int)

  fun encode(context: Context, uri: Uri, startMs: Long, lengthMs: Long, out: File): Long {
    val pcm = decode(context, uri, startMs * 1000, lengthMs * 1000)
    val frameBytes = 2 * pcm.channels
    val frames = pcm.data.size / frameBytes
    val durationMs = frames * 1000L / pcm.rate
    require(durationMs >= 1000) { "Seçilen yerden sonra yeterli müzik yok." }
    fade(pcm, frames)
    write(pcm, out)
    return durationMs
  }

  private fun decode(context: Context, uri: Uri, startUs: Long, lengthUs: Long): Pcm {
    val extractor = MediaExtractor()
    var codec: MediaCodec? = null
    try {
      extractor.setDataSource(context, uri, null)
      val track =
          (0 until extractor.trackCount).firstOrNull {
            extractor.getTrackFormat(it).getString(MediaFormat.KEY_MIME)?.startsWith("audio/") == true
          }
      requireNotNull(track) { "Bu dosyada ses bulunamadı." }
      extractor.selectTrack(track)
      extractor.seekTo(startUs, MediaExtractor.SEEK_TO_CLOSEST_SYNC)

      val input = extractor.getTrackFormat(track)
      val decoder = MediaCodec.createDecoderByType(input.getString(MediaFormat.KEY_MIME)!!)
      codec = decoder
      decoder.configure(input, null, null, 0)
      decoder.start()

      var rate = input.getInteger(MediaFormat.KEY_SAMPLE_RATE)
      var channels = input.getInteger(MediaFormat.KEY_CHANNEL_COUNT)
      val sink = java.io.ByteArrayOutputStream()
      val info = MediaCodec.BufferInfo()
      var inputDone = false
      while (true) {
        if (!inputDone) {
          val index = decoder.dequeueInputBuffer(WAIT_US)
          if (index >= 0) {
            val size = extractor.readSampleData(decoder.getInputBuffer(index)!!, 0)
            if (size < 0) {
              decoder.queueInputBuffer(index, 0, 0, 0, MediaCodec.BUFFER_FLAG_END_OF_STREAM)
              inputDone = true
            } else {
              decoder.queueInputBuffer(index, 0, size, extractor.sampleTime, 0)
              extractor.advance()
            }
          }
        }
        val index = decoder.dequeueOutputBuffer(info, WAIT_US)
        if (index == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) {
          val format = decoder.outputFormat
          rate = format.getInteger(MediaFormat.KEY_SAMPLE_RATE)
          channels = format.getInteger(MediaFormat.KEY_CHANNEL_COUNT)
          val encoding =
              if (format.containsKey(MediaFormat.KEY_PCM_ENCODING))
                  format.getInteger(MediaFormat.KEY_PCM_ENCODING)
              else AudioFormat.ENCODING_PCM_16BIT
          require(encoding == AudioFormat.ENCODING_PCM_16BIT && channels <= 2 && rate <= 48_000) {
            "Bu ses biçimi desteklenmiyor. MP3 veya M4A dene."
          }
        } else if (index >= 0) {
          if (info.size > 0) {
            val chunk = ByteArray(info.size)
            decoder.getOutputBuffer(index)!!.apply { position(info.offset) }.get(chunk)
            sink.write(chunk)
          }
          decoder.releaseOutputBuffer(index, false)
          val limit = (lengthUs * rate / 1_000_000L).toInt() * 2 * channels
          val ended = info.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0
          if (ended || sink.size() >= limit) {
            val all = sink.toByteArray()
            return Pcm(if (all.size > limit) all.copyOf(limit) else all, rate, channels)
          }
        }
      }
    } finally {
      codec?.release()
      extractor.release()
    }
  }

  private fun fade(pcm: Pcm, frames: Int) {
    val samples = ByteBuffer.wrap(pcm.data).order(ByteOrder.nativeOrder()).asShortBuffer()
    val length = minOf((pcm.rate * FADE_SECONDS).toInt(), frames / 2)
    for (i in 0 until length) {
      val gain = i.toFloat() / length
      for (c in 0 until pcm.channels) {
        for (at in intArrayOf(i * pcm.channels + c, (frames - 1 - i) * pcm.channels + c)) {
          samples.put(at, (samples.get(at) * gain).toInt().toShort())
        }
      }
    }
  }

  private fun write(pcm: Pcm, out: File) {
    val mime = MediaFormat.MIMETYPE_AUDIO_AAC
    val format =
        MediaFormat.createAudioFormat(mime, pcm.rate, pcm.channels).apply {
          setInteger(MediaFormat.KEY_BIT_RATE, BIT_RATE)
          setInteger(MediaFormat.KEY_AAC_PROFILE, MediaCodecInfo.CodecProfileLevel.AACObjectLC)
        }
    val encoder = MediaCodec.createEncoderByType(mime)
    val muxer = MediaMuxer(out.path, MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4)
    try {
      encoder.configure(format, null, null, MediaCodec.CONFIGURE_FLAG_ENCODE)
      encoder.start()
      val info = MediaCodec.BufferInfo()
      val frameBytes = 2 * pcm.channels
      var offset = 0
      var inputDone = false
      var track = -1
      while (true) {
        if (!inputDone) {
          val index = encoder.dequeueInputBuffer(WAIT_US)
          if (index >= 0) {
            val buffer = encoder.getInputBuffer(index)!!
            val size =
                minOf(buffer.remaining() / frameBytes * frameBytes, pcm.data.size - offset)
            val timeUs = offset / frameBytes * 1_000_000L / pcm.rate
            buffer.put(pcm.data, offset, size)
            offset += size
            inputDone = offset >= pcm.data.size
            encoder.queueInputBuffer(
                index, 0, size, timeUs, if (inputDone) MediaCodec.BUFFER_FLAG_END_OF_STREAM else 0)
          }
        }
        val index = encoder.dequeueOutputBuffer(info, WAIT_US)
        if (index == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) {
          track = muxer.addTrack(encoder.outputFormat)
          muxer.start()
        } else if (index >= 0) {
          val isConfig = info.flags and MediaCodec.BUFFER_FLAG_CODEC_CONFIG != 0
          if (info.size > 0 && !isConfig) {
            muxer.writeSampleData(track, encoder.getOutputBuffer(index)!!, info)
          }
          encoder.releaseOutputBuffer(index, false)
          if (info.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0) break
        }
      }
      muxer.stop()
    } finally {
      encoder.release()
      muxer.release()
    }
  }
}
