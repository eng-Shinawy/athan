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

class AdhanService : Service() {
  private var player: MediaPlayer? = null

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
    val notification = Notification.Builder(this, "adhan")
      .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
      .setContentTitle("حان الآن موعد صلاة " + (intent?.getStringExtra("name") ?: ""))
      .addAction(Notification.Action.Builder(null, "إيقاف", stop).build())
      .setDeleteIntent(stop)
      .build()
    if (Build.VERSION.SDK_INT >= 29) {
      startForeground(1, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK)
    } else {
      startForeground(1, notification)
    }

    player?.release()
    val fallback = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
    val chosen = Alarms.prefs(this).getString("sound", "").orEmpty()
    player = (if (chosen.isEmpty()) null else create(Uri.parse(chosen))) ?: create(fallback)
    player?.start() ?: stopSelf()
    return START_NOT_STICKY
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
    super.onDestroy()
  }
}
