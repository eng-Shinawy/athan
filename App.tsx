import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StatusBar, StyleSheet, Switch, Text, useColorScheme, View } from 'react-native';
import AdhanAlarm from './modules/adhan-alarm';
import { CITIES, City } from './src/cities';
import { scheduleWeek } from './src/notifications';
import { getPrayers } from './src/prayers';
import Sounds from './src/Sounds';
import { dark, light, right, row } from './src/theme';

const MODES = [['system', 'تلقائي'], ['light', 'فاتح'], ['dark', 'داكن']] as const;
type Mode = (typeof MODES)[number][0];

const clock = (d: Date) => d.toLocaleTimeString('ar-EG', { hour: 'numeric', minute: '2-digit' });

export default function App() {
  const system = useColorScheme();
  const [mode, setMode] = useState<Mode>('system');
  const [preAlert, setPreAlert] = useState(true);
  const [fajrSpecial, setFajrSpecial] = useState(true);
  const [city, setCity] = useState<City | null>(null);
  const [ready, setReady] = useState(false);
  const [picking, setPicking] = useState(false);
  const [message, setMessage] = useState('');
  const [now, setNow] = useState(new Date());
  const [audio, setAudio] = useState<'idle' | 'playing' | 'muted'>('idle');

  useEffect(() => {
    const id = setInterval(() => setAudio(AdhanAlarm.state()), 700);
    return () => clearInterval(id);
  }, []);

  const isDark = mode === 'dark' || (mode === 'system' && system === 'dark');
  const c = isDark ? dark : light;

  useEffect(() => {
    AsyncStorage.multiGet(['city', 'mode', 'preAlert', 'fajrSpecial'])
      .then(([saved, m, pre, fajr]) => {
        if (fajr[1]) setFajrSpecial(fajr[1] === '1');
        if (saved[1]) setCity(JSON.parse(saved[1]));
        else setPicking(true);
        if (m[1]) setMode(m[1] as Mode);
        if (pre[1]) setPreAlert(pre[1] === '1');
      })
      .catch(() => setPicking(true))
      .finally(() => setReady(true));
    const id = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!ready || !city) return;
    scheduleWeek(city, preAlert)
      .then((ok) => setMessage(ok ? '' : 'فعّل إذن الإشعارات من الإعدادات'))
      .catch(() => setMessage('تعذر ضبط التنبيهات'));
  }, [ready, city, preAlert]);

  async function choose(next: City) {
    setCity(next);
    setPicking(false);
    await AsyncStorage.setItem('city', JSON.stringify(next));
  }

  async function useGps() {
    try {
      const { granted } = await Location.requestForegroundPermissionsAsync();
      if (!granted) return setMessage('محتاجين إذن الموقع');
      const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      await choose({ name: 'موقعي الحالي', lat: coords.latitude, lng: coords.longitude });
    } catch {
      setMessage('تعذر تحديد الموقع، اختار المدينة من القائمة');
    }
  }

  const today = city ? getPrayers(city, now) : [];
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const next = today.find((p) => p.time > now) ?? (city ? getPrayers(city, tomorrow)[0] : undefined);
  const left = next ? Math.ceil((next.time.getTime() - now.getTime()) / 60000) : 0;

  const card = [s.card, { backgroundColor: c.card }];
  const text = [s.text, { color: c.text }];

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />
      <ScrollView contentContainerStyle={s.screen} keyboardShouldPersistTaps="handled">
        <Pressable style={card} onPress={() => setPicking(!picking)}>
          <Text style={[s.title, { color: c.text }]}>📍 {city?.name ?? 'اختار مدينتك'} ▾</Text>
        </Pressable>
        {!!message && <Text style={[s.center, { color: '#d9534f' }]}>{message}</Text>}

        {picking ? (
          <View style={card}>
            <Pressable style={s.line} onPress={useGps}>
              <Text style={text}>حدد موقعي بالـGPS (الأدق)</Text>
            </Pressable>
            {CITIES.map((x) => (
              <Pressable key={x.name} style={[s.line, { borderTopWidth: 1, borderColor: c.line }]} onPress={() => choose(x)}>
                <Text style={text}>{x.name}</Text>
              </Pressable>
            ))}
          </View>
        ) : (
          <>
            {next && (
              <View style={[s.card, s.hero, { backgroundColor: c.accent }]}>
                <Text style={[s.center, { color: c.onAccent }]}>الصلاة القادمة</Text>
                <Text style={[s.big, { color: c.onAccent }]}>{next.name}</Text>
                <Text style={[s.title, { color: c.onAccent }]}>{clock(next.time)}</Text>
                <Text style={[s.center, { color: c.onAccent }]}>
                  باقي {Math.floor(left / 60)} ساعة و {left % 60} دقيقة
                </Text>
              </View>
            )}
            <View style={card}>
              {today.map((p) => (
                <View key={p.key} style={[s.prayer, next?.time.getTime() === p.time.getTime() && { backgroundColor: c.soft }]}>
                  <Text style={text}>{p.name}</Text>
                  <Text style={text}>{clock(p.time)}</Text>
                </View>
              ))}
            </View>

            <View style={card}>
              <View style={s.setting}>
                <Text style={[text, { flex: 1 }]}>تنبيه صوتي قبل الأذان بربع ساعة</Text>
                <Switch
                  value={preAlert}
                  trackColor={{ true: c.accent, false: c.line }}
                  onValueChange={(v) => {
                    setPreAlert(v);
                    AsyncStorage.setItem('preAlert', v ? '1' : '0');
                  }}
                />
              </View>
              <Pressable style={[s.chip, { backgroundColor: c.soft }]} onPress={() => AdhanAlarm.announce(next?.name ?? 'الظهر')}>
                <Text style={[s.center, { color: c.text }]}>▶ جرّب صوت التنبيه</Text>
              </Pressable>
              <View style={s.setting}>
                <Text style={[text, { flex: 1 }]}>أذان خاص للفجر (الصلاة خير من النوم)</Text>
                <Switch
                  value={fajrSpecial}
                  trackColor={{ true: c.accent, false: c.line }}
                  onValueChange={(v) => {
                    setFajrSpecial(v);
                    AdhanAlarm.setFajrSpecial(v);
                    AsyncStorage.setItem('fajrSpecial', v ? '1' : '0');
                  }}
                />
              </View>
              <Pressable style={[s.chip, { backgroundColor: c.soft }]} onPress={() => AdhanAlarm.play('الفجر')}>
                <Text style={[s.center, { color: c.text }]}>▶ جرّب أذان الفجر</Text>
              </Pressable>
              <Pressable style={[s.chip, { backgroundColor: c.soft }]} onPress={() => AdhanAlarm.stop()}>
                <Text style={[s.center, { color: c.text }]}>■ إيقاف</Text>
              </Pressable>
              <Text style={text}>المظهر</Text>
              <View style={s.modes}>
                {MODES.map(([key, label]) => (
                  <Pressable
                    key={key}
                    style={[s.chip, { flex: 1, backgroundColor: mode === key ? c.accent : c.soft }]}
                    onPress={() => {
                      setMode(key);
                      AsyncStorage.setItem('mode', key);
                    }}
                  >
                    <Text style={[s.center, { color: mode === key ? c.onAccent : c.text }]}>{label}</Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <Sounds c={c} />
          </>
        )}
      </ScrollView>
      {audio !== 'idle' && (
        <View style={[s.player, { backgroundColor: c.card, borderColor: c.accent }]}>
          <Pressable style={[s.chip, { flex: 1, backgroundColor: c.soft }]} onPress={() => AdhanAlarm.toggleMute()}>
            <Text style={[s.center, { color: c.text }]}>{audio === 'muted' ? '🔊 تشغيل الصوت' : '🔇 كتم'}</Text>
          </Pressable>
          <Pressable style={[s.chip, { flex: 1, backgroundColor: c.accent }]} onPress={() => AdhanAlarm.stop()}>
            <Text style={[s.center, { color: c.onAccent }]}>■ إيقاف</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  screen: { padding: 16, paddingTop: 52, paddingBottom: 40, gap: 14 },
  card: { borderRadius: 18, padding: 14, gap: 8 },
  hero: { alignItems: 'center', paddingVertical: 22, gap: 2 },
  title: { fontSize: 22, textAlign: 'center' },
  big: { fontSize: 40, fontWeight: 'bold' },
  center: { fontSize: 15, textAlign: 'center' },
  text: { fontSize: 18, textAlign: right },
  line: { paddingVertical: 12 },
  prayer: { flexDirection: row, justifyContent: 'space-between', padding: 12, borderRadius: 10 },
  setting: { flexDirection: row, alignItems: 'center', gap: 10 },
  modes: { flexDirection: row, gap: 8 },
  chip: { borderRadius: 10, padding: 11 },
  player: { flexDirection: row, gap: 10, margin: 12, marginBottom: 28, padding: 10, borderRadius: 16, borderWidth: 1 },
});
