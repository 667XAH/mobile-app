import { useEffect, useState } from 'react';
import { FlatList, Image, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Header from '../components/Header';
import { Failed, Loading, Nothing } from '../components/LoadState';
import { useApi } from '../api/http';
import { Article, randomArticles, searchArticles } from '../api/wiki';
import { colors } from '../theme';
import type { ScreenProps } from '../types';

export default function Articles({ go, back }: ScreenProps) {
  const { bottom } = useSafeAreaInsets();
  const [input, setInput] = useState('');
  const [query, setQuery] = useState('');
  const { data, loading, error, reload } = useApi(
    () => (query ? searchArticles(query) : randomArticles()),
    [query],
  );

  // Запрос уходит, когда человек перестал печатать
  useEffect(() => {
    const t = setTimeout(() => setQuery(input.trim()), 600);
    return () => clearTimeout(t);
  }, [input]);

  return (
    <View style={s.root}>
      <Header title="Статьи" onBack={back} />

      <View style={s.search}>
        <Ionicons name="search" size={15} color="#7C8496" />
        <TextInput
          value={input}
          onChangeText={setInput}
          placeholder="Найти в Википедии"
          placeholderTextColor="#8C93A3"
          style={s.input}
          returnKeyType="search"
          onSubmitEditing={() => setQuery(input.trim())}
          autoCorrect={false}
        />
        {input ? (
          <Pressable onPress={() => setInput('')} hitSlop={10}>
            <Ionicons name="close-circle" size={16} color="#9AA1AF" />
          </Pressable>
        ) : null}
      </View>

      <Text style={s.caption}>{query ? `РЕЗУЛЬТАТЫ: ${query.toUpperCase()}` : 'СЛУЧАЙНЫЕ СТАТЬИ'}</Text>

      {loading && !data ? (
        <Loading text="Загружаем статьи…" />
      ) : error && !data ? (
        <Failed message={error} onRetry={reload} />
      ) : (
        <FlatList
          data={data ?? []}
          keyExtractor={(a) => String(a.id)}
          keyboardShouldPersistTaps="handled"
          refreshControl={<RefreshControl refreshing={loading} onRefresh={reload} tintColor={colors.primary} />}
          ListEmptyComponent={<Nothing title="Статей не нашлось" text="Попробуйте другой запрос." />}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: bottom + 20, flexGrow: 1 }}
          renderItem={({ item }) => <Row a={item} onPress={() => go('article', { title: item.title })} />}
        />
      )}
    </View>
  );
}

function Row({ a, onPress }: { a: Article; onPress: () => void }) {
  return (
    <Pressable style={s.row} onPress={onPress}>
      {a.thumb ? (
        <Image source={{ uri: a.thumb }} style={s.thumb} />
      ) : (
        <View style={[s.thumb, s.noThumb]}>
          <Ionicons name="document-text-outline" size={22} color={colors.tintDeep} />
        </View>
      )}
      <View style={{ flex: 1 }}>
        <Text style={s.title} numberOfLines={2}>{a.title}</Text>
        <Text style={s.text} numberOfLines={3}>{a.text}</Text>
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fff' },
  search: {
    height: 38,
    marginHorizontal: 20,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 19,
    backgroundColor: '#F2F4F8',
  },
  input: { flex: 1, fontSize: 13, color: colors.text, padding: 0 },
  caption: { fontSize: 10, color: colors.muted, letterSpacing: 0.6, marginHorizontal: 20, marginTop: 18, marginBottom: 4 },
  row: { flexDirection: 'row', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.line },
  thumb: { width: 72, height: 72, borderRadius: 10, backgroundColor: colors.tint },
  noThumb: { alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 14, fontWeight: '700', color: colors.text },
  text: { fontSize: 12, lineHeight: 17, color: colors.muted, marginTop: 3 },
});
