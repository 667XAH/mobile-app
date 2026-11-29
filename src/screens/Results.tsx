import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Button from '../components/Button';
import { activeCount, applyFilters, emptyFilters, setFilters, useSearch } from '../data/filters';
import { catalog, money } from '../data/shop';
import { plural } from '../api/http';
import { colors } from '../theme';
import type { ScreenProps } from '../types';

const sorts = ['По умолчанию', 'Сначала дешёвые', 'Сначала дорогие', 'По рейтингу'];

export default function Results({ go, back }: ScreenProps) {
  const { top, bottom } = useSafeAreaInsets();
  const { filters, query } = useSearch();
  const count = activeCount(filters);
  const [sort, setSort] = useState(0);
  const items = applyFilters(catalog, filters, query).sort((a, b) =>
    sort === 1 ? a.price - b.price : sort === 2 ? b.price - a.price : sort === 3 ? b.rating - a.rating : 0,
  );

  return (
    <View style={[s.root, { paddingTop: top + 12 }]}>
      <View style={s.row}>
        <Pressable onPress={back} hitSlop={12} accessibilityRole="button" accessibilityLabel="Назад">
          <Ionicons name="chevron-back" size={24} color={colors.primary} />
        </Pressable>
        <View style={s.field}>
          <Ionicons name="search" size={16} color={colors.text} />
          <Text style={s.query}>{query}</Text>
        </View>
      </View>

      <View style={s.tools}>
        <Pressable style={s.tool} onPress={() => setSort((v) => (v + 1) % sorts.length)}>
          <Ionicons name="swap-vertical" size={14} color={colors.text} />
          <Text style={s.toolText}>{sorts[sort]}</Text>
          <Ionicons name="chevron-down" size={12} color={colors.muted} />
        </Pressable>
        <Pressable style={s.tool} onPress={() => go('filter')}>
          <Ionicons name="options-outline" size={14} color={colors.text} />
          <Text style={s.toolText}>Фильтр</Text>
          {count > 0 && (
            <View style={s.badge}>
              <Text style={s.badgeText}>{count}</Text>
            </View>
          )}
        </Pressable>
      </View>

      <Text style={s.found}>
        {items.length > 0
          ? `Найдено ${items.length} ${plural(items.length, 'товар', 'товара', 'товаров')}`
          : 'Ничего не найдено'}
      </Text>

      {items.length === 0 && (
        <View style={s.empty}>
          <Ionicons name="search-outline" size={40} color={colors.tintDeep} />
          <Text style={s.emptyText}>Попробуйте другой запрос или ослабьте фильтры.</Text>
          {count > 0 && <Button title="Сбросить фильтры" variant="outline" onPress={() => setFilters(emptyFilters())} style={s.emptyBtn} />}
        </View>
      )}

      <ScrollView contentContainerStyle={[s.grid, { paddingBottom: bottom + 20 }]} showsVerticalScrollIndicator={false}>
        {items.map((p) => (
          <Pressable key={p.id} style={s.card} onPress={() => go('product', { productId: p.id })}>
            <View style={s.img}>
              <Ionicons name="image-outline" size={26} color={colors.tintDeep} />
            </View>
            <Text style={s.name} numberOfLines={1}>{p.name}</Text>
            <View style={s.meta}>
              <Text style={s.price}>{money(p.price)}</Text>
              <Text style={s.rating}>★ {p.rating.toFixed(1).replace('.', ',')}</Text>
            </View>
          </Pressable>
        ))}
      </ScrollView>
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
  query: { fontSize: 14, color: colors.text },
  tools: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20, marginTop: 14 },
  tool: {
    height: 32,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.line,
  },
  toolText: { fontSize: 12, color: colors.text },
  badge: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontSize: 9, fontWeight: '700', color: '#fff' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingHorizontal: 20, paddingTop: 10 },
  card: { width: '47.8%', backgroundColor: colors.card, borderRadius: 10, overflow: 'hidden', paddingBottom: 10 },
  img: { height: 100, backgroundColor: colors.tint, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 11, color: colors.text, marginTop: 10, paddingHorizontal: 10 },
  meta: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4, paddingHorizontal: 10 },
  price: { fontSize: 12, fontWeight: '700', color: colors.text },
  rating: { fontSize: 11, color: colors.muted },
  found: { fontSize: 11, color: colors.muted, paddingHorizontal: 20, marginTop: 12 },
  empty: { alignItems: 'center', paddingHorizontal: 40, paddingTop: 40, gap: 12 },
  emptyText: { fontSize: 13, color: colors.muted, textAlign: 'center' },
  emptyBtn: { alignSelf: 'stretch' },
});
