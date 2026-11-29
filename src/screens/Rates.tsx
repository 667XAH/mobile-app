import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Header from '../components/Header';
import { Failed, Loading } from '../components/LoadState';
import { formatNum, monthsGen, useApi } from '../api/http';
import { convert, currencies, fetchRates } from '../api/rates';
import { colors } from '../theme';
import type { ScreenProps } from '../types';

export default function Rates({ back }: ScreenProps) {
  const { bottom } = useSafeAreaInsets();
  const { data, loading, error, reload } = useApi(fetchRates, []);
  const [base, setBase] = useState('USD');
  const [text, setText] = useState('100');

  const amount = Number(text.replace(',', '.')) || 0;
  const list = currencies.filter((c) => c.code !== base && data?.rates[c.code]);

  const onChange = (v: string) => setText(v.replace(/[^\d.,]/g, '').slice(0, 12));

  const updated = data
    ? `${data.updated.getDate()} ${monthsGen[data.updated.getMonth()]}, ${String(data.updated.getHours()).padStart(2, '0')}:${String(data.updated.getMinutes()).padStart(2, '0')}`
    : '';

  return (
    <View style={s.root}>
      <Header title="Курсы валют" onBack={back} />

      {loading && !data ? (
        <Loading text="Загружаем курсы…" />
      ) : error && !data ? (
        <Failed message={error} onRetry={reload} />
      ) : data ? (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={reload} tintColor={colors.primary} />}
          contentContainerStyle={{ paddingBottom: bottom + 24 }}
        >
          <View style={s.card}>
            <Text style={s.cardLabel}>У меня есть</Text>
            <View style={s.amountRow}>
              <TextInput
                value={text}
                onChangeText={onChange}
                keyboardType="decimal-pad"
                style={s.amount}
                selectTextOnFocus
              />
              <Text style={s.code}>{base}</Text>
            </View>
            <Text style={s.baseName}>{currencies.find((c) => c.code === base)?.name}</Text>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips} style={{ flexGrow: 0 }}>
            {currencies.map((c) => {
              const on = c.code === base;
              return (
                <Pressable key={c.code} onPress={() => setBase(c.code)} style={[s.chip, on && s.chipOn]}>
                  <Text style={[s.chipText, on && { color: '#fff' }]}>{c.code}</Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <View style={s.list}>
            {list.map((c) => {
              const value = convert(amount, base, c.code, data.rates);
              const digits = value >= 1000 ? 0 : 2;
              return (
                <Pressable
                  key={c.code}
                  style={s.row}
                  onPress={() => {
                    setText(value >= 1000 ? String(Math.round(value)) : value.toFixed(2));
                    setBase(c.code);
                  }}
                >
                  <View style={s.badge}>
                    <Text style={s.badgeText}>{c.code}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={s.name}>{c.name}</Text>
                    <Text style={s.rate}>
                      1 {base} = {formatNum(convert(1, base, c.code, data.rates), convert(1, base, c.code, data.rates) < 10 ? 4 : 2)} {c.code}
                    </Text>
                  </View>
                  <Text style={s.value}>{formatNum(value, digits)}</Text>
                </Pressable>
              );
            })}
          </View>

          <View style={s.foot}>
            <Ionicons name="time-outline" size={13} color={colors.muted} />
            <Text style={s.footText}>Данные на {updated}. Нажмите на валюту, чтобы сделать её основной.</Text>
          </View>
        </ScrollView>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fff' },
  card: { marginHorizontal: 20, backgroundColor: colors.tint, borderRadius: 14, padding: 16 },
  cardLabel: { fontSize: 11, color: colors.muted },
  amountRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  amount: { flex: 1, fontSize: 32, fontWeight: '700', color: colors.text, padding: 0, letterSpacing: -0.5 },
  code: { fontSize: 16, fontWeight: '700', color: colors.primary },
  baseName: { fontSize: 11, color: colors.muted, marginTop: 4 },
  chips: { paddingHorizontal: 20, gap: 8, paddingVertical: 14 },
  chip: { paddingHorizontal: 12, height: 28, borderRadius: 14, backgroundColor: colors.tint, justifyContent: 'center' },
  chipOn: { backgroundColor: colors.primary },
  chipText: { fontSize: 11, fontWeight: '700', color: colors.primary },
  list: { paddingHorizontal: 20 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: colors.line },
  badge: { width: 44, height: 32, borderRadius: 8, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  badgeText: { fontSize: 11, fontWeight: '700', color: colors.text },
  name: { fontSize: 13, color: colors.text },
  rate: { fontSize: 10, color: colors.muted, marginTop: 2 },
  value: { fontSize: 14, fontWeight: '700', color: colors.text },
  foot: { flexDirection: 'row', gap: 6, paddingHorizontal: 20, marginTop: 16 },
  footText: { flex: 1, fontSize: 11, lineHeight: 16, color: colors.muted },
});
