import { CalculationMethod, Coordinates, PrayerTimes } from 'adhan';
import type { City } from './cities';

const NAMES = { fajr: 'الفجر', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء' } as const;

export function getPrayers(city: City, date: Date) {
  const times = new PrayerTimes(
    new Coordinates(city.lat, city.lng),
    date,
    CalculationMethod.Egyptian(),
  );
  return (Object.keys(NAMES) as (keyof typeof NAMES)[]).map((key) => ({
    key,
    name: NAMES[key],
    time: times[key],
  }));
}
