package expo.modules.adhanalarm

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import org.json.JSONArray

object Alarms {
  private const val MAX = 100

  fun prefs(context: Context) = context.getSharedPreferences("adhan", Context.MODE_PRIVATE)

  private fun pending(context: Context, id: Int, name: String, pre: Boolean) = PendingIntent.getBroadcast(
    context, id, Intent(context, AlarmReceiver::class.java).putExtra("name", name).putExtra("pre", pre),
    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
  )

  fun scheduleAll(context: Context) {
    val manager = context.getSystemService(AlarmManager::class.java)
    for (i in 0 until MAX) manager.cancel(pending(context, i, "", false))
    val list = JSONArray(prefs(context).getString("alarms", "[]"))
    val open = context.packageManager.getLaunchIntentForPackage(context.packageName)
    val show = PendingIntent.getActivity(context, 0, open, PendingIntent.FLAG_IMMUTABLE)
    for (i in 0 until minOf(list.length(), MAX)) {
      val item = list.getJSONObject(i)
      val time = item.getLong("time")
      if (time <= System.currentTimeMillis()) continue
      manager.setAlarmClock(
        AlarmManager.AlarmClockInfo(time, show), pending(context, i, item.getString("name"), item.optBoolean("pre"))
      )
    }
  }
}

class AlarmReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    context.startForegroundService(
      Intent(context, AdhanService::class.java).putExtra("name", intent.getStringExtra("name"))
        .putExtra("pre", intent.getBooleanExtra("pre", false))
    )
  }
}

class BootReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    if (intent.action == Intent.ACTION_BOOT_COMPLETED || intent.action == Intent.ACTION_MY_PACKAGE_REPLACED) {
      Alarms.scheduleAll(context)
    }
  }
}
