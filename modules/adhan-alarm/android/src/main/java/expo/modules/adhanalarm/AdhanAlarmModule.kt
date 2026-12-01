package expo.modules.adhanalarm

import android.content.Intent
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class AdhanAlarmModule : Module() {
  private val context get() = requireNotNull(appContext.reactContext)

  override fun definition() = ModuleDefinition {
    Name("AdhanAlarm")

    AsyncFunction("schedule") { json: String ->
      Alarms.prefs(context).edit().putString("alarms", json).apply()
      Alarms.scheduleAll(context)
    }
    AsyncFunction("setSound") { uri: String ->
      Alarms.prefs(context).edit().putString("sound", uri).apply()
    }
    AsyncFunction("play") { name: String ->
      context.startForegroundService(
        Intent(context, AdhanService::class.java).putExtra("name", name)
      )
    }
    AsyncFunction("setFajrSpecial") { on: Boolean ->
      Alarms.prefs(context).edit().putBoolean("fajrSpecial", on).apply()
    }
    AsyncFunction("announce") { name: String ->
      context.startForegroundService(
        Intent(context, AdhanService::class.java).putExtra("name", name).putExtra("pre", true)
      )
    }
    Function("state") {
      if (!AdhanService.playing) "idle" else if (AdhanService.muted) "muted" else "playing"
    }
    AsyncFunction("toggleMute") {
      context.startService(Intent(context, AdhanService::class.java).setAction("mute"))
    }
    AsyncFunction("stop") {
      context.stopService(Intent(context, AdhanService::class.java))
    }
  }
}
