import { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Button from '../components/Button';
import Header from '../components/Header';
import { Failed, Loading, Nothing } from '../components/LoadState';
import { fetchHolidays, Holiday, sameMonth } from '../api/holidays';
import { monthsGen, monthsShort, parseDay, useApi, weekdays } from '../api/http';
import { createStore, isStringArray } from '../store/createStore';
import { colors } from '../theme';
import type { ScreenProps } from '../types';

// Закреплённые праздники сохраняются на устройстве
const pinned = createStore<string[]>([], { key: 'events:pinned', revive: (r) => (isStringArray(r) ? r : undefined) });

const filters = ['ВСЕ СОБЫТИЯ', 'ЭТОТ МЕСЯЦ', 'ИЗБРАННОЕ'] as const;

const badge = (iso: string) => {
  const d = parseDay(iso);
  return `${d.getDate()} ${monthsShort[d.getMonth()]}`;
};

const fullDate = (iso: string) => {
  const d = parseDay(iso);
  return `${weekdays[d.getDay()]}, ${d.getDate()} ${monthsGen[d.getMonth()]} ${d.getFullYear()}`;
};

const daysLeft = (iso: string) => {
  const t = new Date();
  const today = new Date(t.getFullYear(), t.getMonth(), t.getDate()).getTime();
  return Math.round((parseDay(iso).getTime() - today) / 86400000);
};

const leftText = (iso: string) => {
  const n = daysLeft(iso);
  if (n === 0) return 'Сегодня';
  if (n === 1) return 'Завтра';
  return `Через ${n} дн.`;
};

export default function Events({ back, go }: ScreenProps) {
  const { bottom } = useSafeAreaInsets();
  const { data, loading, error, reload } = useApi(fetchHolidays, []);
  const mine = pinned.useValue();
  const [filter, setFilter] = useState<(typeof filters)[number]>(filters[0]);
  const [open, setOpen] = useState<Holiday | null>(null);

  const toggle = (id: string) => pinned.set(mine.includes(id) ? mine.filter((x) => x !== id) : [...mine, id]);

  const shown = useMemo(() => {
    const all = data ?? [];
    if (filter === 'ЭТОТ МЕСЯЦ') return all.filter((h) => sameMonth(h.date));
    if (filter === 'ИЗБРАННОЕ') return all.filter((h) => mine.includes(h.id));
    return all;
  }, [data, filter, mine]);

  const soon = shown.slice(0, 4);
  const later = shown.slice(4, 14);
  const myList = (data ?? []).filter((h) => mine.includes(h.id));

  return (
    <View style={s.root}>
      <Header
        title="События"
        onBack={back}
        right={
          <Pressable onPress={() => go('search')} hitSlop={10}>
            <Ionicons name="search" size={20} color={colors.primary} />
          </Pressable>
        }
      />

      {loading && !data ? (
        <Loading text="Загружаем календарь…" />
      ) : error && !data ? (
        <Failed message={error} onRetry={reload} />
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: bottom + 24 }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.filters}>
            {filters.map((f) => (
              <Pressable key={f} onPress={() => setFilter(f)} style={[s.chip, filter === f && s.chipOn]}>
                <Text style={[s.chipText, filter === f && { color: '#fff' }]}>{f}</Text>
              </Pressable>
            ))}
          </ScrollView>

          {shown.length === 0 ? (
            <Nothing
              title="Ничего не нашлось"
              text={filter === 'ИЗБРАННОЕ' ? 'Нажмите «Напомнить» у события, и оно появится здесь.' : 'В этом месяце больше нет праздников.'}
            />
          ) : (
            <>
              <Text style={s.section}>Ближайшие</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.cards}>
                {soon.map((h) => (
                  <EventCard key={h.id} h={h} on={mine.includes(h.id)} onToggle={() => toggle(h.id)} onOpen={() => setOpen(h)} />
                ))}
              </ScrollView>
            </>
          )}

          {myList.length > 0 && (
            <>
              <Text style={s.section}>Мои события</Text>
              <View style={s.list}>
                {myList.map((h) => (
                  <Pressable key={h.id} style={s.row} onPress={() => setOpen(h)}>
                    <View style={s.thumb}>
                      <Ionicons name="calendar-outline" size={18} color={colors.tintDeep} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={s.rowTitle} numberOfLines={1}>{h.title}</Text>
                      <Text style={s.rowSub}>{fullDate(h.date)}</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color="#B5BBC7" />
                  </Pressable>
                ))}
              </View>
            </>
          )}

          {later.length > 0 && (
            <>
              <Text style={s.section}>Дальше в календаре</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.cards}>
                {later.map((h) => (
                  <EventCard key={h.id} h={h} on={mine.includes(h.id)} onToggle={() => toggle(h.id)} onOpen={() => setOpen(h)} />
                ))}
              </ScrollView>
            </>
          )}
        </ScrollView>
      )}

      <Modal visible={!!open} transparent animationType="fade" onRequestClose={() => setOpen(null)}>
        <Pressable style={s.overlay} onPress={() => setOpen(null)}>
          <Pressable style={s.dialog} onPress={() => {}}>
            {open ? (
              <>
                <Text style={s.dialogDate}>{badge(open.date)}</Text>
                <Text style={s.dialogTitle}>{open.title}</Text>
                <Text style={s.dialogSub}>{open.english}</Text>
                <Text style={s.dialogText}>
                  {fullDate(open.date)}. {leftText(open.date)}. Государственный праздник, нерабочий день.
                </Text>
                <Button
                  title={mine.includes(open.id) ? 'Убрать из списка' : 'Напомнить'}
                  variant={mine.includes(open.id) ? 'outline' : 'solid'}
                  onPress={() => {
                    toggle(open.id);
                    setOpen(null);
                  }}
                  style={{ marginTop: 18 }}
                />
              </>
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

function EventCard({ h, on, onToggle, onOpen }: { h: Holiday; on: boolean; onToggle: () => void; onOpen: () => void }) {
  return (
    <Pressable onPress={onOpen} style={s.card}>
      <View style={s.cover}>
        <Ionicons name="image-outline" size={26} color={colors.tintDeep} />
        <View style={s.date}>
          <Text style={s.dateText}>{badge(h.date)}</Text>
        </View>
      </View>
      <Text style={s.cardTitle} numberOfLines={2}>{h.title}</Text>
      <Text style={s.cardSub}>{leftText(h.date)}</Text>
      <Pressable onPress={onToggle} style={[s.action, on && s.actionOn]}>
        <Text style={[s.actionText, on && { color: '#fff' }]}>{on ? 'В списке' : 'Напомнить'}</Text>
      </Pressable>
    </Pressable>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fff' },
  filters: { paddingHorizontal: 20, gap: 8, paddingVertical: 4 },
  chip: { paddingHorizontal: 11, height: 26, borderRadius: 13, backgroundColor: colors.tint, justifyContent: 'center' },
  chipOn: { backgroundColor: colors.primary },
  chipText: { fontSize: 9, fontWeight: '700', color: colors.primary, letterSpacing: 0.3 },
  section: { fontSize: 15, fontWeight: '700', color: colors.text, paddingHorizontal: 20, marginTop: 22, marginBottom: 12 },
  cards: { paddingHorizontal: 20, gap: 12 },
  card: { width: 190, backgroundColor: colors.card, borderRadius: 10, padding: 8 },
  cover: { height: 92, borderRadius: 8, backgroundColor: colors.tint, alignItems: 'center', justifyContent: 'center' },
  date: { position: 'absolute', top: 8, right: 8, backgroundColor: colors.primary, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 3 },
  dateText: { fontSize: 9, fontWeight: '700', color: '#fff' },
  cardTitle: { fontSize: 12, fontWeight: '700', color: colors.text, marginTop: 10, minHeight: 32 },
  cardSub: { fontSize: 10, color: colors.muted, marginTop: 2 },
  action: { height: 30, borderRadius: 6, borderWidth: 1, borderColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginTop: 10, backgroundColor: '#fff' },
  actionOn: { backgroundColor: colors.primary },
  actionText: { fontSize: 11, fontWeight: '600', color: colors.primary },
  list: { paddingHorizontal: 20, gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.card, borderRadius: 10, padding: 8 },
  thumb: { width: 44, height: 44, borderRadius: 8, backgroundColor: colors.tint, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { fontSize: 12, fontWeight: '700', color: colors.text },
  rowSub: { fontSize: 10, color: colors.muted, marginTop: 2 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28 },
  dialog: { width: '100%', backgroundColor: '#fff', borderRadius: 16, padding: 20 },
  dialogDate: { fontSize: 11, fontWeight: '700', color: colors.primary, textAlign: 'center' },
  dialogTitle: { fontSize: 17, fontWeight: '700', color: colors.text, textAlign: 'center', marginTop: 6 },
  dialogSub: { fontSize: 11, color: colors.muted, textAlign: 'center', marginTop: 2 },
  dialogText: { fontSize: 12, lineHeight: 18, color: colors.muted, textAlign: 'center', marginTop: 12 },
});
