import { useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Avatar from '../components/Avatar';
import TabBar from '../components/TabBar';
import { refreshChats, useChats, useTyping } from '../services/chat';
import { shortWhen } from '../utils/time';
import { colors } from '../theme';
import type { ScreenProps } from '../types';

export default function Chats({ go, reset }: ScreenProps) {
  const { top } = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const chats = useChats();

  const load = () =>
    refreshChats()
      .then(() => setError(''))
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Не удалось загрузить чаты.'));

  useEffect(() => {
    load();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const q = query.trim().toLowerCase();
  const shown = chats.filter((c) => c.name.toLowerCase().includes(q) || c.last.toLowerCase().includes(q));

  return (
    <View style={s.root}>
      <View style={[s.head, { paddingTop: top + 12 }]}>
        <View style={s.edit} />
        <Text style={s.title}>Чаты</Text>
        <Pressable
          style={s.compose}
          onPress={() => go('friends')}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Новый чат"
        >
          <Ionicons name="create-outline" size={20} color={colors.primary} />
        </Pressable>
      </View>

      <View style={s.search}>
        <Ionicons name="search" size={15} color="#7C8496" />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Поиск"
          placeholderTextColor="#8C93A3"
          style={s.input}
        />
      </View>

      {error ? <Text style={s.error}>{error}</Text> : null}

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        {shown.length === 0 ? (
          <Text style={s.none}>
            {q ? 'Ничего не нашлось' : 'Пока нет переписок. Нажмите на карандаш, чтобы написать другу.'}
          </Text>
        ) : null}
        {shown.map((c) => (
          <Row key={c.id} id={c.id} name={c.name} last={c.last} at={c.at} unread={c.unread} onPress={() => go('chat', { chatId: c.id })} />
        ))}
      </ScrollView>

      <TabBar active="chats" reset={reset} />
    </View>
  );
}

type RowProps = { id: string; name: string; last: string; at: number; unread: number; onPress: () => void };

function Row({ id, name, last, at, unread, onPress }: RowProps) {
  const typing = useTyping(id);
  return (
    <Pressable
      style={s.row}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${name}. ${typing ? 'печатает' : last}${unread ? `. Непрочитанных: ${unread}` : ''}`}
    >
      <Avatar size={44} name={name} />
      <View style={s.body}>
        <View style={s.top}>
          <Text style={s.name} numberOfLines={1}>
            {name}
          </Text>
          <Text style={s.when}>{shortWhen(at)}</Text>
        </View>
        <Text style={[s.text, typing && { color: colors.primary }]} numberOfLines={2}>
          {typing ? 'печатает…' : last}
        </Text>
      </View>
      {unread ? (
        <View style={s.badge}>
          <Text style={s.badgeText}>{unread}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fff' },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  edit: { width: 48, fontSize: 14, fontWeight: '600', color: colors.primary },
  title: { flex: 1, textAlign: 'center', fontSize: 15, fontWeight: '700', color: colors.text },
  compose: { width: 48, alignItems: 'flex-end' },
  search: {
    height: 38,
    marginHorizontal: 20,
    marginBottom: 8,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 19,
    backgroundColor: '#F2F4F8',
  },
  input: { flex: 1, fontSize: 13, color: colors.text, padding: 0 },
  list: { paddingHorizontal: 20, paddingBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  body: { flex: 1 },
  top: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  name: { flex: 1, fontSize: 14, fontWeight: '700', color: colors.text },
  when: { fontSize: 11, color: colors.muted },
  none: { fontSize: 13, color: colors.muted, textAlign: 'center', marginTop: 40, paddingHorizontal: 20 },
  error: { fontSize: 11, color: colors.danger, textAlign: 'center', paddingHorizontal: 20, marginBottom: 4 },
  text: { fontSize: 12, lineHeight: 16, color: colors.muted, marginTop: 2 },
  badge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    paddingHorizontal: 6,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontSize: 11, fontWeight: '700', color: '#fff' },
});
