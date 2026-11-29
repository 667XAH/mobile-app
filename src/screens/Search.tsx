import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import TabBar from '../components/TabBar';
import { clearRecent, removeRecent, runQuery, useSearch } from '../data/filters';
import { colors } from '../theme';
import type { ScreenProps } from '../types';

export default function Search({ go, back, reset }: ScreenProps) {
  const { top } = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const { recent } = useSearch();

  const submit = (q: string) => {
    if (!q.trim()) return;
    runQuery(q);
    go('results');
  };

  return (
    <View style={[s.root, { paddingTop: top + 12 }]}>
      <View style={s.row}>
        <Pressable onPress={back} hitSlop={12} accessibilityRole="button" accessibilityLabel="Назад">
          <Ionicons name="chevron-back" size={24} color={colors.primary} />
        </Pressable>
        <View style={s.field}>
          <Ionicons name="search" size={16} color={colors.text} />
          <TextInput
            autoFocus
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={() => submit(query)}
            returnKeyType="search"
            placeholder="Поиск"
            placeholderTextColor={colors.placeholder}
            style={s.input}
          />
        </View>
      </View>

      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.list}>
        <View style={s.captionRow}>
          <Text style={s.caption}>НЕДАВНИЕ ЗАПРОСЫ</Text>
          {recent.length > 0 && (
            <Pressable onPress={clearRecent} hitSlop={10} accessibilityRole="button">
              <Text style={s.clear}>Очистить</Text>
            </Pressable>
          )}
        </View>
        {recent.length === 0 && <Text style={s.none}>Здесь появятся ваши запросы</Text>}
        {recent.map((r) => (
          <Pressable key={r} style={s.item} onPress={() => submit(r)}>
            <Text style={s.itemText}>{r}</Text>
            <Pressable
              hitSlop={10}
              onPress={() => removeRecent(r)}
              accessibilityRole="button"
              accessibilityLabel={`Удалить запрос ${r}`}
            >
              <Ionicons name="close-circle" size={16} color="#9AA1AF" />
            </Pressable>
          </Pressable>
        ))}
      </ScrollView>
      <TabBar active="search" reset={reset} />
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fff' },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, gap: 6 },
  field: {
    flex: 1,
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    backgroundColor: colors.card,
  },
  input: { flex: 1, fontSize: 14, color: colors.text, padding: 0 },
  list: { paddingHorizontal: 20, paddingTop: 24, flexGrow: 1 },
  captionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  caption: { fontSize: 10, color: colors.muted, letterSpacing: 0.6 },
  clear: { fontSize: 11, fontWeight: '600', color: colors.primary },
  none: { fontSize: 13, color: colors.muted, marginTop: 10 },
  item: { height: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  itemText: { fontSize: 14, color: colors.text },
});
