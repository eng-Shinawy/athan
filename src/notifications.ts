import * as Notifications from 'expo-notifications';
import AdhanAlarm, { Alarm } from '../modules/adhan-alarm';
import type { City } from './cities';
import { getPrayers } from './prayers';

const DAYS = 7;
const BEFORE_MS = 15 * 60 * 1000;

export async function scheduleWeek(city: City, preAlert: boolean): Promise<boolean> {
  const { granted } = await Notifications.requestPermissionsAsync();
  await Notifications.cancelAllScheduledNotificationsAsync(); // تنبيهات النسخ القديمة

  const alarms: Alarm[] = [];
  for (let i = 0; i < DAYS; i++) {
    const day = new Date();
    day.setDate(day.getDate() + i);
    for (const p of getPrayers(city, day)) {
      if (preAlert) alarms.push({ time: p.time.getTime() - BEFORE_MS, name: p.name, pre: true });
      alarms.push({ time: p.time.getTime(), name: p.name, pre: false });
    }
  }
  await AdhanAlarm.schedule(JSON.stringify(alarms));
  return granted;
}
