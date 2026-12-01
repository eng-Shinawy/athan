import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CITIES, City } from './src/cities';
import { scheduleWeek } from './src/notifications';
import { getPrayers } from './src/prayers';
import Sounds from './src/Sounds';

export default function App() {
  const [city, setCity] = useState<City | null>(null);
  const [picking, setPicking] = useState(false);
  const [message, setMessage] = useState('');
  const [, setTick] = useState(0);

  useEffect(() => {
    AsyncStorage.getItem('city')
      .then((v) => (v ? setCity(JSON.parse(v)) : setPicking(true)))
      .catch(() => setPicking(true));
    const id = setInterval(() => setTick((t) => t + 1), 60000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!city) return;
    scheduleWeek(city)
      .then((ok) => setMessage(ok ? '' : 'فعّل إذن الإشعارات من الإعدادات'))
      .catch(() => setMessage('تعذر ضبط التنبيهات'));
  }, [city]);

  async function choose(c: City) {
    setCity(c);
    setPicking(false);
    await AsyncStorage.setItem('city', JSON.stringify(c));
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

  return (
    <ScrollView contentContainerStyle={s.screen} keyboardShouldPersistTaps="handled">
      <Pressable style={s.row} onPress={() => setPicking(!picking)}>
        <Text style={s.title}>{city?.name ?? 'اختار مدينتك'} ▾</Text>
      </Pressable>
      {!!message && <Text style={s.warn}>{message}</Text>}
      {picking ? (
        <View>
          <Pressable style={s.row} onPress={useGps}>
            <Text style={s.text}>📍 حدد موقعي بالـGPS (الأدق)</Text>
          </Pressable>
          {CITIES.map((c) => (
            <Pressable key={c.name} style={s.row} onPress={() => choose(c)}>
              <Text style={s.text}>{c.name}</Text>
            </Pressable>
          ))}
        </View>
      ) : (
        city &&
        getPrayers(city, new Date()).map((p) => (
          <View key={p.key} style={[s.row, s.prayer]}>
            <Text style={s.text}>{p.name}</Text>
            <Text style={s.text}>{p.time.toLocaleTimeString('ar-EG', { hour: 'numeric', minute: '2-digit' })}</Text>
          </View>
        ))
      )}
      {!picking && <Sounds />}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  screen: { padding: 20, paddingTop: 60 },
  row: { padding: 14, borderBottomWidth: 1, borderColor: '#ddd' },
  prayer: { flexDirection: 'row-reverse', justifyContent: 'space-between' },
  title: { fontSize: 24, textAlign: 'center' },
  text: { fontSize: 18, textAlign: 'right' },
  warn: { color: '#b00', textAlign: 'center', padding: 8 },
});
