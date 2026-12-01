import * as Notifications from 'expo-notifications';
import AdhanAlarm, { Alarm } from '../modules/adhan-alarm';
import type { City } from './cities';
import { getPrayers } from './prayers';

const CHANNEL = 'prayers';
const DAYS = 7;
const BEFORE_MS = 15 * 60 * 1000;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

async function schedule(title: string, date: Date) {
  if (date.getTime() <= Date.now()) return;
  await Notifications.scheduleNotificationAsync({
    content: { title },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: CHANNEL },
  });
}

export async function scheduleWeek(city: City): Promise<boolean> {
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: 'مواقيت الصلاة',
    importance: Notifications.AndroidImportance.MAX,
  });
  const { granted } = await Notifications.requestPermissionsAsync();
  if (!granted) return false;

  await Notifications.cancelAllScheduledNotificationsAsync();
  const alarms: Alarm[] = [];
  for (let i = 0; i < DAYS; i++) {
    const day = new Date();
    day.setDate(day.getDate() + i);
    for (const p of getPrayers(city, day)) {
      await schedule(`اقتربت صلاة ${p.name}`, new Date(p.time.getTime() - BEFORE_MS));
      alarms.push({ time: p.time.getTime(), name: p.name });
    }
  }
  await AdhanAlarm.schedule(JSON.stringify(alarms));
  return true;
}
