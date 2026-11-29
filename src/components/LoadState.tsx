import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Button from './Button';
import { colors } from '../theme';

export function Loading({ text = 'Загружаем…' }: { text?: string }) {
  return (
    <View style={s.center}>
      <ActivityIndicator color={colors.primary} />
      <Text style={s.text}>{text}</Text>
    </View>
  );
}

export function Failed({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <View style={s.center}>
      <View style={s.icon}>
        <Ionicons name="cloud-offline-outline" size={26} color={colors.tintDeep} />
      </View>
      <Text style={s.title}>Не получилось загрузить</Text>
      <Text style={s.text}>{message}</Text>
      <Button title="Повторить" onPress={onRetry} style={s.btn} />
    </View>
  );
}

export function Nothing({ title, text }: { title: string; text?: string }) {
  return (
    <View style={s.center}>
      <View style={s.icon}>
        <Ionicons name="search-outline" size={26} color={colors.tintDeep} />
      </View>
      <Text style={s.title}>{title}</Text>
      {text ? <Text style={s.text}>{text}</Text> : null}
    </View>
  );
}

const s = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 36, paddingVertical: 40, gap: 8 },
  icon: {
    width: 64,
    height: 64,
    borderRadius: 18,
    backgroundColor: colors.tint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  title: { fontSize: 16, fontWeight: '700', color: colors.text },
  text: { fontSize: 13, lineHeight: 19, color: colors.muted, textAlign: 'center' },
  btn: { height: 40, paddingHorizontal: 24, marginTop: 10 },
});
