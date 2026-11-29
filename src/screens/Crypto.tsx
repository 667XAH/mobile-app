import { useMemo, useState } from 'react';
import { FlatList, Image, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Header from '../components/Header';
import { Failed, Loading, Nothing } from '../components/LoadState';
import { Coin, Fiat, fetchCoins, fiats } from '../api/crypto';
import { formatNum, useApi } from '../api/http';
import { colors } from '../theme';
import type { ScreenProps } from '../types';

const priceText = (p: number) => formatNum(p, p >= 100 ? 0 : p >= 1 ? 2 : 4);

export default function Crypto({ back }: ScreenProps) {
  const { bottom } = useSafeAreaInsets();
  const [fiat, setFiat] = useState<Fiat>('usd');
  const [query, setQuery] = useState('');
  const { data, loading, error, reload } = useApi(() => fetchCoins(fiat), [fiat]);
  const rows = data && data[0]?.fiat === fiat ? data : null;
  const sign = fiats.find((f) => f.code === fiat)?.sign ?? '';

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (rows ?? []).filter((c) => c.name.toLowerCase().includes(q) || c.symbol.toLowerCase().includes(q));
  }, [rows, query]);

  return (
    <View style={s.root}>
      <Header title="Криптовалюты" onBack={back} />

      <View style={s.segments}>
        {fiats.map((f) => (
          <Pressable key={f.code} onPress={() => setFiat(f.code)} style={[s.seg, fiat === f.code && s.segOn]}>
            <Text style={[s.segText, fiat === f.code && s.segTextOn]}>{f.code.toUpperCase()}</Text>
          </Pressable>
        ))}
      </View>

      <View style={s.search}>
        <Ionicons name="search" size={15} color="#7C8496" />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Название или тикер"
          placeholderTextColor="#8C93A3"
          style={s.input}
          autoCapitalize="none"
          autoCorrect={false}
        />
      </View>

      {loading && !rows ? (
        <Loading text="Загружаем котировки…" />
      ) : error && !rows ? (
        <Failed message={error} onRetry={reload} />
      ) : (
        <FlatList
          data={shown}
          keyExtractor={(c) => c.id}
          keyboardShouldPersistTaps="handled"
          refreshControl={<RefreshControl refreshing={loading} onRefresh={reload} tintColor={colors.primary} />}
          ListEmptyComponent={<Nothing title="Ничего не нашлось" text="Проверьте название монеты." />}
          ListFooterComponent={
            error ? <Text style={s.stale}>Не удалось обновить, показаны прошлые данные.</Text> : undefined
          }
          contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: bottom + 20, flexGrow: 1 }}
          renderItem={({ item, index }) => <Row coin={item} sign={sign} place={index + 1} />}
        />
      )}
    </View>
  );
}

function Row({ coin, sign, place }: { coin: Coin; sign: string; place: number }) {
  const up = (coin.change ?? 0) >= 0;
  return (
    <View style={s.row}>
      <Text style={s.place}>{place}</Text>
      <Image source={{ uri: coin.image }} style={s.icon} />
      <View style={{ flex: 1 }}>
        <Text style={s.name}>{coin.name}</Text>
        <Text style={s.symbol}>{coin.symbol}</Text>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={s.price}>
          {sign}
          {priceText(coin.price)}
        </Text>
        {coin.change === null ? (
          <Text style={s.symbol}>—</Text>
        ) : (
          <Text style={[s.change, { color: up ? '#1E9E5A' : colors.danger }]}>
            {up ? '+' : '−'}
            {formatNum(Math.abs(coin.change), 2)}%
          </Text>
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fff' },
  segments: { flexDirection: 'row', marginHorizontal: 20, padding: 3, borderRadius: 10, backgroundColor: colors.card },
  seg: { flex: 1, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: '#fff' },
  segText: { fontSize: 12, color: colors.muted },
  segTextOn: { color: colors.text, fontWeight: '600' },
  search: {
    height: 38,
    marginHorizontal: 20,
    marginTop: 12,
    marginBottom: 4,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 19,
    backgroundColor: '#F2F4F8',
  },
  input: { flex: 1, fontSize: 13, color: colors.text, padding: 0 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: colors.line },
  place: { width: 18, fontSize: 11, color: colors.muted },
  icon: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.card },
  name: { fontSize: 13, fontWeight: '700', color: colors.text },
  symbol: { fontSize: 11, color: colors.muted, marginTop: 2 },
  price: { fontSize: 13, fontWeight: '700', color: colors.text },
  change: { fontSize: 11, fontWeight: '600', marginTop: 2 },
  stale: { fontSize: 11, color: colors.muted, textAlign: 'center', paddingVertical: 14 },
});
