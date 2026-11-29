import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Header from '../components/Header';
import { Failed, Loading } from '../components/LoadState';
import { useApi } from '../api/http';
import { City, cities, deg, describe, fetchForecast, searchCity } from '../api/weather';
import { createStore } from '../store/createStore';
import { colors } from '../theme';
import type { IconName, ScreenProps } from '../types';

const isCity = (v: unknown): v is City => {
  const c = v as City;
  return !!c && typeof c.name === 'string' && typeof c.lat === 'number' && typeof c.lon === 'number';
};

// Последний выбранный город запоминается между запусками
const cityStore = createStore<City>(cities[0], { key: 'weather:city', revive: (r) => (isCity(r) ? r : undefined) });

export default function Weather({ back }: ScreenProps) {
  const { bottom } = useSafeAreaInsets();
  const city = cityStore.useValue();
  const setCity = cityStore.set;
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<{ q: string; list: City[] } | null>(null);
  const { data, loading, error, reload } = useApi(() => fetchForecast(city), [city.lat, city.lon]);

  // Ищем город через полсекунды после последнего символа
  const q = query.trim();
  useEffect(() => {
    if (q.length < 2) return;
    let alive = true;
    const timer = setTimeout(() => {
      searchCity(q)
        .then((list) => alive && setResult({ q, list }))
        .catch(() => alive && setResult({ q, list: [] }));
    }, 500);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [q]);

  // Результаты показываем только для текущего запроса; пока ответа нет — идёт поиск
  const active = q.length >= 2;
  const found = active && result?.q === q ? result.list : null;
  const searching = active && result?.q !== q;

  const choose = (c: City) => {
    setCity(c);
    setQuery('');
  };

  const fresh = data && data.key === `${city.lat},${city.lon}` ? data : null;
  const now = fresh?.now;
  const info = now ? describe(now.code) : null;

  return (
    <View style={s.root}>
      <Header title="Погода" onBack={back} />

      <View style={s.search}>
        <Ionicons name="search" size={15} color="#7C8496" />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Найти город"
          placeholderTextColor="#8C93A3"
          style={s.input}
          autoCorrect={false}
        />
        {query ? (
          <Pressable onPress={() => setQuery('')} hitSlop={10}>
            <Ionicons name="close-circle" size={16} color="#9AA1AF" />
          </Pressable>
        ) : null}
      </View>

      {found !== null || searching ? (
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.results}>
          {searching && !found ? <Text style={s.hint}>Ищем…</Text> : null}
          {found && found.length === 0 && !searching ? <Text style={s.hint}>Такой город не найден.</Text> : null}
          {(found ?? []).map((c, i) => (
            <Pressable key={`${c.name}-${i}`} style={s.result} onPress={() => choose(c)}>
              <Text style={s.resultName}>{c.name}</Text>
              {c.sub ? <Text style={s.resultSub}>{c.sub}</Text> : null}
            </Pressable>
          ))}
        </ScrollView>
      ) : (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips} style={{ flexGrow: 0 }}>
            {[...(cities.some((c) => c.name === city.name) ? [] : [city]), ...cities].map((c) => {
              const on = c.name === city.name;
              return (
                <Pressable key={c.name} onPress={() => setCity(c)} style={[s.chip, on && s.chipOn]}>
                  <Text style={[s.chipText, on && { color: '#fff' }]}>{c.name}</Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {loading && !fresh ? (
            <Loading text="Получаем прогноз…" />
          ) : error && !fresh ? (
            <Failed message={error} onRetry={reload} />
          ) : fresh && now && info ? (
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: bottom + 24 }}>
              <View style={s.hero}>
                <Text style={s.heroCity}>{city.name}</Text>
                <View style={s.heroRow}>
                  <Ionicons name={info.icon} size={54} color={colors.primary} />
                  <Text style={s.temp}>{deg(now.temp)}</Text>
                </View>
                <Text style={s.cond}>{info.text}</Text>
                <View style={s.facts}>
                  <Fact icon="thermometer-outline" label="Ощущается" value={deg(now.feels)} />
                  <Fact icon="water-outline" label="Влажность" value={`${Math.round(now.humidity)}%`} />
                  <Fact icon="speedometer-outline" label="Ветер" value={`${Math.round(now.wind)} м/с`} />
                </View>
              </View>

              <Text style={s.section}>Сегодня по часам</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.hours}>
                {fresh.hours.map((h, i) => (
                  <View key={h.label + i} style={s.hour}>
                    <Text style={s.hourTime}>{i === 0 ? 'Сейчас' : h.label}</Text>
                    <Ionicons name={describe(h.code).icon} size={20} color={colors.primary} />
                    <Text style={s.hourTemp}>{deg(h.temp)}</Text>
                  </View>
                ))}
              </ScrollView>

              <Text style={s.section}>На неделю</Text>
              <View style={s.days}>
                {fresh.days.map((d, i) => (
                  <View key={d.label + i} style={s.day}>
                    <Text style={s.dayName}>{d.label}</Text>
                    <Ionicons name={describe(d.code).icon} size={18} color={colors.primary} />
                    <Text style={s.dayText} numberOfLines={1}>{describe(d.code).text}</Text>
                    <Text style={s.dayMin}>{deg(d.min)}</Text>
                    <Text style={s.dayMax}>{deg(d.max)}</Text>
                  </View>
                ))}
              </View>
            </ScrollView>
          ) : null}
        </>
      )}
    </View>
  );
}

function Fact({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  return (
    <View style={s.fact}>
      <Ionicons name={icon} size={16} color={colors.muted} />
      <Text style={s.factValue}>{value}</Text>
      <Text style={s.factLabel}>{label}</Text>
    </View>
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
  results: { paddingHorizontal: 20, paddingTop: 8 },
  hint: { fontSize: 13, color: colors.muted, paddingVertical: 14 },
  result: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.line },
  resultName: { fontSize: 14, color: colors.text, fontWeight: '600' },
  resultSub: { fontSize: 11, color: colors.muted, marginTop: 2 },
  chips: { paddingHorizontal: 20, gap: 8, paddingVertical: 14 },
  chip: { paddingHorizontal: 12, height: 28, borderRadius: 14, backgroundColor: colors.tint, justifyContent: 'center' },
  chipOn: { backgroundColor: colors.primary },
  chipText: { fontSize: 11, fontWeight: '700', color: colors.primary },
  hero: { marginHorizontal: 20, backgroundColor: colors.tint, borderRadius: 14, padding: 18, alignItems: 'center' },
  heroCity: { fontSize: 14, fontWeight: '700', color: colors.text },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 8 },
  temp: { fontSize: 56, fontWeight: '700', color: colors.text, letterSpacing: -1.5 },
  cond: { fontSize: 13, color: colors.muted, marginTop: 2 },
  facts: { flexDirection: 'row', alignSelf: 'stretch', marginTop: 18, paddingTop: 14, borderTopWidth: 1, borderTopColor: colors.tintDeep },
  fact: { flex: 1, alignItems: 'center', gap: 3 },
  factValue: { fontSize: 14, fontWeight: '700', color: colors.text },
  factLabel: { fontSize: 10, color: colors.muted },
  section: { fontSize: 15, fontWeight: '700', color: colors.text, paddingHorizontal: 20, marginTop: 24, marginBottom: 12 },
  hours: { paddingHorizontal: 20, gap: 8 },
  hour: { width: 62, paddingVertical: 12, borderRadius: 10, backgroundColor: colors.card, alignItems: 'center', gap: 8 },
  hourTime: { fontSize: 10, color: colors.muted },
  hourTemp: { fontSize: 13, fontWeight: '700', color: colors.text },
  days: { marginHorizontal: 20, backgroundColor: colors.card, borderRadius: 10, paddingHorizontal: 12 },
  day: { flexDirection: 'row', alignItems: 'center', gap: 10, height: 46 },
  dayName: { width: 62, fontSize: 12, fontWeight: '600', color: colors.text },
  dayText: { flex: 1, fontSize: 11, color: colors.muted },
  dayMin: { width: 34, textAlign: 'right', fontSize: 12, color: colors.muted },
  dayMax: { width: 34, textAlign: 'right', fontSize: 12, fontWeight: '700', color: colors.text },
});
