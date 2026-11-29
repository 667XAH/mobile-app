import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Button from '../components/Button';
import Header from '../components/Header';
import { money, productById } from '../data/shop';
import { cartTotal, changeQty, useCart } from '../store/cart';
import { colors } from '../theme';
import type { ScreenProps } from '../types';

export default function Bag({ go, back, reset }: ScreenProps) {
  const { bottom } = useSafeAreaInsets();
  const lines = useCart();
  const total = cartTotal(lines);

  return (
    <View style={s.root}>
      <Header title="Ваша корзина" onBack={back} />

      {lines.length === 0 ? (
        <View style={s.empty}>
          <View style={s.emptyIcon}>
            <Ionicons name="bag-outline" size={30} color={colors.tintDeep} />
          </View>
          <Text style={s.emptyTitle}>В корзине пусто</Text>
          <Text style={s.emptyText}>Добавьте что-нибудь из каталога, и оно появится здесь.</Text>
          <Button title="К покупкам" onPress={() => reset('shop')} style={s.emptyBtn} />
        </View>
      ) : (
        <>
          <ScrollView contentContainerStyle={s.list} showsVerticalScrollIndicator={false}>
            {lines.map((l) => {
              const p = productById(l.productId);
              if (!p) return null;
              return (
                <View key={l.key} style={s.row}>
                  <Pressable style={s.thumb} onPress={() => go('product', { productId: p.id })}>
                    <Ionicons name="image-outline" size={22} color={colors.tintDeep} />
                  </Pressable>
                  <View style={s.info}>
                    <Text style={s.name} numberOfLines={1}>{p.name}</Text>
                    <Text style={s.meta}>
                      {l.color} / {l.size}
                    </Text>
                    <View style={s.stepper}>
                      <Pressable onPress={() => changeQty(l.key, -1)} hitSlop={8} style={s.step}>
                        <Ionicons name={l.qty === 1 ? 'trash-outline' : 'remove'} size={13} color={colors.primary} />
                      </Pressable>
                      <Text style={s.qty}>{l.qty}</Text>
                      <Pressable onPress={() => changeQty(l.key, 1)} hitSlop={8} style={s.step}>
                        <Ionicons name="add" size={13} color={colors.primary} />
                      </Pressable>
                    </View>
                  </View>
                  <Text style={s.price}>{money(p.price * l.qty)}</Text>
                </View>
              );
            })}
          </ScrollView>

          <View style={[s.footer, { paddingBottom: bottom + 12 }]}>
            <View style={s.totalRow}>
              <Text style={s.totalLabel}>Итого</Text>
              <Text style={s.totalValue}>{money(total)}</Text>
            </View>
            <Button title="Оформить заказ" onPress={() => go('checkout')} />
          </View>
        </>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fff' },
  list: { paddingHorizontal: 20, paddingTop: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  thumb: { width: 56, height: 56, borderRadius: 8, backgroundColor: colors.tint, alignItems: 'center', justifyContent: 'center' },
  info: { flex: 1 },
  name: { fontSize: 12, fontWeight: '700', color: colors.text },
  meta: { fontSize: 10, color: colors.muted, marginTop: 2 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 },
  step: { width: 22, height: 22, borderRadius: 11, backgroundColor: colors.tint, alignItems: 'center', justifyContent: 'center' },
  qty: { fontSize: 12, color: colors.text, minWidth: 12, textAlign: 'center' },
  price: { fontSize: 13, fontWeight: '700', color: colors.text },
  footer: { paddingHorizontal: 20, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.line, backgroundColor: '#fff' },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  totalLabel: { fontSize: 12, color: colors.muted },
  totalValue: { fontSize: 18, fontWeight: '700', color: colors.text },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 30 },
  emptyIcon: { width: 76, height: 76, borderRadius: 20, backgroundColor: colors.tint, alignItems: 'center', justifyContent: 'center', marginBottom: 22 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
  emptyText: { fontSize: 13, lineHeight: 19, color: colors.muted, textAlign: 'center', marginTop: 6 },
  emptyBtn: { height: 40, paddingHorizontal: 26, marginTop: 22 },
});
