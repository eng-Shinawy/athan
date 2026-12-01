import AsyncStorage from '@react-native-async-storage/async-storage';
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import AdhanAlarm from '../modules/adhan-alarm';
import { right, row, Theme } from './theme';

const RES = 'android.resource://com.engshinawy.athan/raw/';
const BUILT_IN = [
  { name: 'أذان كامل (مرفق)', uri: RES + 'adhan_full' },
  { name: 'أذان قصير (مرفق)', uri: RES + 'adhan_short' },
  { name: 'صوت المنبه الافتراضي', uri: '' },
];

type Sound = { name: string; uri: string };

export default function Sounds({ c }: { c: Theme }) {
  const [sounds, setSounds] = useState<Sound[]>([]);
  const [selected, setSelected] = useState(BUILT_IN[0].uri);
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    AsyncStorage.multiGet(['sounds', 'sound']).then(([list, current]) => {
      if (list[1]) setSounds(JSON.parse(list[1]));
      const uri = current[1] ?? BUILT_IN[0].uri;
      setSelected(uri);
      AdhanAlarm.setSound(uri);
    });
  }, []);

  async function select(uri: string) {
    await AdhanAlarm.setSound(uri);
    await AsyncStorage.setItem('sound', uri);
    setSelected(uri);
  }

  async function add(sound: Sound) {
    const next = [...sounds, sound];
    setSounds(next);
    await AsyncStorage.setItem('sounds', JSON.stringify(next));
    await select(sound.uri);
    setName('');
    setUrl('');
    setMessage('تم حفظ الصوت. اضغط "تجربة" للتأكد منه');
  }

  async function remove(uri: string) {
    const next = sounds.filter((x) => x.uri !== uri);
    setSounds(next);
    await AsyncStorage.setItem('sounds', JSON.stringify(next));
    if (selected === uri) await select(BUILT_IN[0].uri);
    try { new File(uri).delete(); } catch {}
  }

  const target = () => new File(Paths.document, `adhan-${Date.now()}.audio`);

  async function fromDevice() {
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: 'audio/*', copyToCacheDirectory: true });
      if (result.canceled) return;
      const file = target();
      await new File(result.assets[0].uri).copy(file);
      await add({ name: name.trim() || result.assets[0].name, uri: file.uri });
    } catch {
      setMessage('تعذر إضافة الملف');
    }
  }

  async function fromLink() {
    if (!url.trim().startsWith('https://')) return setMessage('اكتب رابط مباشر يبدأ بـ https://');
    try {
      setMessage('جاري التحميل...');
      const file = target();
      await File.downloadFileAsync(url.trim(), file);
      await add({ name: name.trim() || `صوت ${sounds.length + 1}`, uri: file.uri });
    } catch {
      setMessage('تعذر التحميل، راجع الرابط والإنترنت');
    }
  }

  const input = [s.input, { borderColor: c.line, color: c.text }];
  const button = (label: string, onPress: () => void, grow = false) => (
    <Pressable style={[s.button, { backgroundColor: c.accent }, grow && { flex: 1 }]} onPress={onPress}>
      <Text style={[s.label, { color: c.onAccent }]}>{label}</Text>
    </Pressable>
  );

  return (
    <View style={[s.box, { backgroundColor: c.card }]}>
      <Text style={[s.head, { color: c.text }]}>صوت الأذان</Text>
      {[...BUILT_IN, ...sounds].map((x) => (
        <View key={x.uri || 'default'} style={[s.item, selected === x.uri && { backgroundColor: c.soft }]}>
          <Pressable style={{ flex: 1 }} onPress={() => select(x.uri)}>
            <Text style={[s.text, { color: c.text }]}>{selected === x.uri ? '● ' : '○ '}{x.name}</Text>
          </Pressable>
          {sounds.includes(x) && (
            <Pressable onPress={() => remove(x.uri)}><Text style={{ color: c.muted }}>حذف</Text></Pressable>
          )}
        </View>
      ))}
      <View style={s.pair}>
        {button('▶ تجربة', () => AdhanAlarm.play('(تجربة)'), true)}
        {button('■ إيقاف', () => AdhanAlarm.stop(), true)}
      </View>
      <TextInput style={input} placeholderTextColor={c.muted} placeholder="اسم الشيخ (اختياري)" value={name} onChangeText={setName} />
      {button('اختار صوت من الجهاز', fromDevice)}
      <TextInput style={input} placeholderTextColor={c.muted} placeholder="رابط ملف الأذان https" value={url} onChangeText={setUrl} autoCapitalize="none" />
      {button('حمّل من الرابط', fromLink)}
      {!!message && <Text style={[s.text, { color: c.muted }]}>{message}</Text>}
    </View>
  );
}

const s = StyleSheet.create({
  box: { borderRadius: 18, padding: 14, gap: 8 },
  head: { fontSize: 20, fontWeight: 'bold', textAlign: right },
  item: { flexDirection: row, alignItems: 'center', gap: 10, padding: 11, borderRadius: 10 },
  text: { fontSize: 16, textAlign: right },
  input: { borderWidth: 1, borderRadius: 10, padding: 10, textAlign: right },
  pair: { flexDirection: row, gap: 8 },
  button: { borderRadius: 10, padding: 12 },
  label: { textAlign: 'center', fontSize: 16 },
});
