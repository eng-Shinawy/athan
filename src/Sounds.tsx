import AsyncStorage from '@react-native-async-storage/async-storage';
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import AdhanAlarm from '../modules/adhan-alarm';

type Sound = { name: string; uri: string };

export default function Sounds() {
  const [sounds, setSounds] = useState<Sound[]>([]);
  const [selected, setSelected] = useState('');
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    AsyncStorage.multiGet(['sounds', 'sound']).then(([list, current]) => {
      if (list[1]) setSounds(JSON.parse(list[1]));
      if (current[1]) setSelected(current[1]);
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

  return (
    <View style={s.box}>
      <Text style={s.head}>صوت الأذان</Text>
      {[{ name: 'صوت المنبه الافتراضي', uri: '' }, ...sounds].map((x) => (
        <Pressable key={x.uri || 'default'} style={s.item} onPress={() => select(x.uri)}>
          <Text style={s.text}>{selected === x.uri ? '✅ ' : '⬜ '}{x.name}</Text>
        </Pressable>
      ))}
      <TextInput style={s.input} placeholder="اسم الشيخ (اختياري)" value={name} onChangeText={setName} />
      <Pressable style={s.button} onPress={fromDevice}><Text style={s.label}>اختار صوت من الجهاز</Text></Pressable>
      <TextInput style={s.input} placeholder="https://رابط ملف الأذان" value={url} onChangeText={setUrl} autoCapitalize="none" />
      <Pressable style={s.button} onPress={fromLink}><Text style={s.label}>حمّل من الرابط</Text></Pressable>
      <Pressable style={s.button} onPress={() => AdhanAlarm.play('(تجربة)')}><Text style={s.label}>▶ تجربة</Text></Pressable>
      <Pressable style={s.button} onPress={() => AdhanAlarm.stop()}><Text style={s.label}>■ إيقاف</Text></Pressable>
      {!!message && <Text style={s.text}>{message}</Text>}
    </View>
  );
}

const s = StyleSheet.create({
  box: { marginTop: 28, gap: 8 },
  head: { fontSize: 20, textAlign: 'right' },
  item: { padding: 10 },
  text: { fontSize: 16, textAlign: 'right' },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 10, textAlign: 'right' },
  button: { backgroundColor: '#146c43', borderRadius: 8, padding: 12 },
  label: { color: '#fff', textAlign: 'center', fontSize: 16 },
});
