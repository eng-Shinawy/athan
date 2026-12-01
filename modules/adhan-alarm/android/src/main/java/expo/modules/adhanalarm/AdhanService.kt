package expo.modules.adhanalarm

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.media.RingtoneManager
import android.net.Uri
import android.os.Build
import android.os.IBinder
import android.os.PowerManager
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import java.util.Locale

class AdhanService : Service() {
  private var player: MediaPlayer? = null

  private var tts: TextToSpeech? = null

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    if (intent?.action == "stop") {
      stopSelf()
      return START_NOT_STICKY
    }
    getSystemService(NotificationManager::class.java).createNotificationChannel(
      NotificationChannel("adhan", "الأذان", NotificationManager.IMPORTANCE_HIGH).apply {
        setSound(null, null)
      }
    )
    val stop = PendingIntent.getService(
      this, 1, Intent(this, AdhanService::class.java).setAction("stop"),
      PendingIntent.FLAG_IMMUTABLE
    )
    val name = intent?.getStringExtra("name") ?: ""
    val pre = intent?.getBooleanExtra("pre", false) == true
    val title = (if (pre) "اقتربت صلاة " else "حان الآن موعد صلاة ") + name
    val notification = Notification.Builder(this, "adhan")
      .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
      .setContentTitle(title)
      .addAction(Notification.Action.Builder(null, "إيقاف", stop).build())
      .setDeleteIntent(stop)
      .build()
    if (Build.VERSION.SDK_INT >= 29) {
      startForeground(1, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK)
    } else {
      startForeground(1, notification)
    }

    player?.release()
    player = null
    tts?.shutdown()
    tts = null
    if (pre) {
      // إشعار يفضل ظاهر بعد ما الصوت يخلص
      getSystemService(NotificationManager::class.java).notify(
        2,
        Notification.Builder(this, "adhan")
          .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
          .setContentTitle(title)
          .build()
      )
      speak(title)
      return START_NOT_STICKY
    }
    val fallback = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
    val chosen = Alarms.prefs(this).getString("sound", "").orEmpty()
    player = (if (chosen.isEmpty()) null else create(Uri.parse(chosen))) ?: create(fallback)
    player?.start() ?: stopSelf()
    return START_NOT_STICKY
  }

  private fun speak(text: String) {
    tts = TextToSpeech(this) { status ->
      val engine = tts
      if (status != TextToSpeech.SUCCESS || engine == null ||
        engine.setLanguage(Locale("ar")) < TextToSpeech.LANG_AVAILABLE
      ) {
        beep()
        return@TextToSpeech
      }
      engine.setAudioAttributes(
        AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).build()
      )
      engine.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
        override fun onStart(id: String?) {}
        override fun onDone(id: String?) { stopSelf() }
        @Deprecated("Deprecated in Java")
        override fun onError(id: String?) { stopSelf() }
      })
      engine.speak(text, TextToSpeech.QUEUE_FLUSH, null, "pre")
    }
  }

  // لو مفيش صوت عربي على الموبايل
  private fun beep() {
    player = create(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION))
    player?.start() ?: stopSelf()
  }

  private fun create(uri: Uri): MediaPlayer? {
    val p = MediaPlayer()
    return try {
      p.setAudioAttributes(
        AudioAttributes.Builder()
          .setUsage(AudioAttributes.USAGE_ALARM)
          .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
          .build()
      )
      p.setWakeMode(this, PowerManager.PARTIAL_WAKE_LOCK)
      p.setDataSource(this, uri)
      p.setOnCompletionListener { stopSelf() }
      p.prepare()
      p
    } catch (e: Exception) {
      p.release()
      null
    }
  }

  override fun onDestroy() {
    player?.release()
    player = null
    tts?.shutdown()
    tts = null
    super.onDestroy()
  }
}
