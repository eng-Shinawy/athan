package expo.modules.adhanalarm

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.media.MediaPlayer
import android.media.RingtoneManager
import android.net.Uri
import android.os.Build
import android.os.IBinder
import android.os.PowerManager

class AdhanService : Service() {
  private var player: MediaPlayer? = null
  private var focus: AudioFocusRequest? = null
  private var title = ""

  companion object {
    @Volatile var playing = false
    @Volatile var muted = false
  }

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    if (intent?.action == "stop") {
      stopSelf()
      return START_NOT_STICKY
    }
    if (intent?.action == "mute") {
      val p = player
      if (p == null) {
        stopSelf()
      } else {
        muted = !muted
        val volume = if (muted) 0f else 1f
        p.setVolume(volume, volume)
        show()
      }
      return START_NOT_STICKY
    }
    getSystemService(NotificationManager::class.java).createNotificationChannel(
      NotificationChannel("adhan", "الأذان", NotificationManager.IMPORTANCE_HIGH).apply {
        setSound(null, null)
      }
    )
    val name = intent?.getStringExtra("name") ?: ""
    val pre = intent?.getBooleanExtra("pre", false) == true
    title = (if (pre) "اقتربت صلاة " else "حان الآن موعد صلاة ") + name
    muted = false
    playing = true
    show()
    requestFocus()

    player?.release()
    player = null
    if (pre) {
      // إشعار يفضل ظاهر بعد ما الصوت يخلص
      getSystemService(NotificationManager::class.java).notify(
        2,
        Notification.Builder(this, "adhan")
          .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
          .setContentTitle(title)
          .build()
      )
      val key = mapOf("الفجر" to "fajr", "الظهر" to "dhuhr", "العصر" to "asr", "المغرب" to "maghrib", "العشاء" to "isha")[name]
      player = key?.let { create(raw("pre_$it")) }
        ?: create(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION))
      player?.start() ?: stopSelf()
      return START_NOT_STICKY
    }
    val fallback = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
    val chosen = Alarms.prefs(this).getString("sound", "").orEmpty()
    val special = name == "الفجر" && Alarms.prefs(this).getBoolean("fajrSpecial", true)
    player = (if (special) create(raw("adhan_fajr")) else null) ?: (if (chosen.isEmpty()) null else create(Uri.parse(chosen))) ?: create(fallback)
    player?.start() ?: stopSelf()
    return START_NOT_STICKY
  }

  private fun action(name: String, code: Int) = PendingIntent.getService(
    this, code, Intent(this, AdhanService::class.java).setAction(name), PendingIntent.FLAG_IMMUTABLE
  )

  private fun show() {
    val stop = action("stop", 1)
    val open = PendingIntent.getActivity(
      this, 3, packageManager.getLaunchIntentForPackage(packageName), PendingIntent.FLAG_IMMUTABLE
    )
    val builder = Notification.Builder(this, "adhan")
      .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
      .setContentTitle(title)
      .setContentIntent(open)
      .setOngoing(true)
      .setVisibility(Notification.VISIBILITY_PUBLIC)
      .addAction(Notification.Action.Builder(null, if (muted) "تشغيل الصوت" else "كتم", action("mute", 2)).build())
      .addAction(Notification.Action.Builder(null, "إيقاف", stop).build())
      .setDeleteIntent(stop)
    if (Build.VERSION.SDK_INT >= 31) builder.setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE)
    if (Build.VERSION.SDK_INT >= 29) {
      startForeground(1, builder.build(), ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK)
    } else {
      startForeground(1, builder.build())
    }
  }

  // يوقف الأذان لو جت مكالمة أو تطبيق تاني أخد الصوت
  private fun requestFocus() {
    val audio = getSystemService(AudioManager::class.java)
    focus?.let { audio.abandonAudioFocusRequest(it) }
    val request = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
      .setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).build())
      .setOnAudioFocusChangeListener { change ->
        if (change == AudioManager.AUDIOFOCUS_LOSS || change == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT) stopSelf()
      }
      .build()
    focus = request
    audio.requestAudioFocus(request)
  }

  private fun raw(name: String) = Uri.parse("android.resource://$packageName/raw/$name")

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
    playing = false
    muted = false
    focus?.let { getSystemService(AudioManager::class.java).abandonAudioFocusRequest(it) }
    super.onDestroy()
  }
}
