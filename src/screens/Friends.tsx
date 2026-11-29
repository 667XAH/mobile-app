import { useMemo, useState } from 'react';
import {
  Alert,
  Image,
  Linking,
  Modal,
  Pressable,
  RefreshControl,
  SectionList,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Avatar from '../components/Avatar';
import Button from '../components/Button';
import TabBar from '../components/TabBar';
import { Failed, Loading, Nothing } from '../components/LoadState';
import { fetchFriends, Friend } from '../api/friends';
import { useApi } from '../api/http';
import { startChat } from '../services/chat';
import { colors } from '../theme';
import type { ScreenProps } from '../types';

export default function Friends({ go, reset }: ScreenProps) {
  const { top } = useSafeAreaInsets();
  const { data, loading, error, reload } = useApi(() => fetchFriends(), []);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<Friend | null>(null);

  const sections = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = (data ?? []).filter((f) => f.name.toLowerCase().includes(q));
    const map = new Map<string, Friend[]>();
    list.forEach((f) => {
      const k = f.name[0].toUpperCase();
      map.set(k, [...(map.get(k) ?? []), f]);
    });
    return [...map.entries()].map(([title, items]) => ({ title, data: items }));
  }, [data, query]);

  return (
    <View style={s.root}>
      <View style={[s.head, { paddingTop: top + 12 }]}>
        <View style={s.side} />
        <Text style={s.title}>Друзья</Text>
        <Pressable style={[s.side, { alignItems: 'flex-end' }]} onPress={reload} hitSlop={10}>
          <Ionicons name="refresh" size={19} color={colors.primary} />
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

      {loading && !data ? (
        <Loading text="Загружаем список…" />
      ) : error && !data ? (
        <Failed message={error} onRetry={reload} />
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(f) => f.id}
          stickySectionHeadersEnabled={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={<RefreshControl refreshing={loading} onRefresh={reload} tintColor={colors.primary} />}
          ListEmptyComponent={<Nothing title="Никого не нашли" text="Попробуйте изменить запрос." />}
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 12, flexGrow: 1 }}
          renderSectionHeader={({ section }) => <Text style={s.letter}>{section.title}</Text>}
          renderItem={({ item }) => (
            <Pressable style={s.row} onPress={() => setOpen(item)}>
              <Face uri={item.photo} size={44} />
              <View style={{ flex: 1 }}>
                <Text style={s.name}>{item.name}</Text>
                <Text style={s.sub}>
                  {item.city}, {item.country}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color="#B5BBC7" />
            </Pressable>
          )}
        />
      )}

      <TabBar active="friends" reset={reset} />

      <Modal visible={!!open} transparent animationType="fade" onRequestClose={() => setOpen(null)}>
        <Pressable style={s.overlay} onPress={() => setOpen(null)}>
          <Pressable style={s.dialog} onPress={() => {}}>
            {open ? (
              <>
                <Face uri={open.photo} size={96} />
                <Text style={s.dName}>{open.name}</Text>
                <Text style={s.dSub}>
                  {open.city}, {open.country}
                </Text>

                <Pressable style={s.line} onPress={() => Linking.openURL(`mailto:${open.email}`)}>
                  <Ionicons name="mail-outline" size={16} color={colors.primary} />
                  <Text style={s.lineText}>{open.email}</Text>
                </Pressable>
                <Pressable style={s.line} onPress={() => Linking.openURL(`tel:${open.phone.replace(/[^\d+]/g, '')}`)}>
                  <Ionicons name="call-outline" size={16} color={colors.primary} />
                  <Text style={s.lineText}>{open.phone}</Text>
                </Pressable>

                <Button
                  title="Написать"
                  onPress={async () => {
                    const name = open.name;
                    setOpen(null);
                    try {
                      const chatId = await startChat(name);
                      go('chat', { chatId });
                    } catch (e) {
                      Alert.alert('Не удалось открыть чат', e instanceof Error ? e.message : '');
                    }
                  }}
                  style={{ alignSelf: 'stretch', marginTop: 18 }}
                />
              </>
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

function Face({ uri, size }: { uri: string; size: number }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <Avatar size={size} />;
  return (
    <Image
      source={{ uri }}
      onError={() => setFailed(true)}
      style={{ width: size, height: size, borderRadius: size * 0.32, backgroundColor: '#E6EDFC' }}
    />
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fff' },
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 12 },
  side: { width: 48 },
  title: { flex: 1, textAlign: 'center', fontSize: 15, fontWeight: '700', color: colors.text },
  search: {
    height: 38,
    marginHorizontal: 20,
    marginBottom: 4,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 19,
    backgroundColor: '#F2F4F8',
  },
  input: { flex: 1, fontSize: 13, color: colors.text, padding: 0 },
  letter: { fontSize: 11, fontWeight: '700', color: colors.primary, marginTop: 14, marginBottom: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  name: { fontSize: 14, fontWeight: '700', color: colors.text },
  sub: { fontSize: 12, color: colors.muted, marginTop: 2 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28 },
  dialog: { width: '100%', backgroundColor: '#fff', borderRadius: 16, padding: 20, alignItems: 'center' },
  dName: { fontSize: 17, fontWeight: '700', color: colors.text, marginTop: 14 },
  dSub: { fontSize: 12, color: colors.muted, marginTop: 2, marginBottom: 10 },
  line: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.line },
  lineText: { fontSize: 13, color: colors.text, flexShrink: 1 },
});
