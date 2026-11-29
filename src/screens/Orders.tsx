import { useEffect, useState } from 'react';
import { Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Header from '../components/Header';
import Button from '../components/Button';
import { money } from '../data/shop';
import { plural } from '../api/http';
import { cancelOrder, Order, OrderStatus, refreshOrders, statusText, useOrders } from '../services/orders';
import { shortWhen, clock } from '../utils/time';
import { colors } from '../theme';
import type { IconName, ScreenProps } from '../types';

const statusIcon: Record<OrderStatus, IconName> = {
  paid: 'card-outline',
  shipped: 'car-outline',
  delivered: 'checkmark-circle-outline',
  cancelled: 'close-circle-outline',
};

const statusColor: Record<OrderStatus, string> = {
  paid: colors.primary,
  shipped: '#E8A33D',
  delivered: '#2FA36B',
  cancelled: colors.muted,
};

export default function Orders({ back, reset }: ScreenProps) {
  const { bottom } = useSafeAreaInsets();
  const orders = useOrders();
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [open, setOpen] = useState<string | null>(null);

  const load = () =>
    refreshOrders()
      .then(() => setError(''))
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Не удалось загрузить заказы.'));

  useEffect(() => {
    load();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const askCancel = (o: Order) =>
    Alert.alert('Отменить заказ?', `Заказ № ${o.number} на ${money(o.total)}. Деньги вернутся на ${o.payment}.`, [
      { text: 'Нет', style: 'cancel' },
      {
        text: 'Отменить заказ',
        style: 'destructive',
        onPress: () => cancelOrder(o.id).catch((e: unknown) => Alert.alert('Не получилось', e instanceof Error ? e.message : '')),
      },
    ]);

  return (
    <View style={s.root}>
      <Header title="Мои заказы" onBack={back} />
      {error ? <Text style={s.error}>{error}</Text> : null}

      <ScrollView
        contentContainerStyle={[s.list, { paddingBottom: bottom + 20 }]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        {orders.length === 0 ? (
          <View style={s.empty}>
            <Ionicons name="receipt-outline" size={44} color={colors.tintDeep} />
            <Text style={s.emptyTitle}>Заказов пока нет</Text>
            <Text style={s.emptyText}>Оформленные заказы появятся здесь вместе со статусом доставки.</Text>
            <Button title="В магазин" onPress={() => reset('shop')} style={{ alignSelf: 'stretch', marginTop: 12 }} />
          </View>
        ) : null}

        {orders.map((o) => {
          const count = o.items.reduce((n, i) => n + i.qty, 0);
          const expanded = open === o.id;
          return (
            <Pressable
              key={o.id}
              style={s.card}
              onPress={() => setOpen(expanded ? null : o.id)}
              accessibilityRole="button"
              accessibilityState={{ expanded }}
            >
              <View style={s.top}>
                <Text style={s.number}>Заказ № {o.number}</Text>
                <View style={[s.pill, { borderColor: statusColor[o.status] }]}>
                  <Ionicons name={statusIcon[o.status]} size={12} color={statusColor[o.status]} />
                  <Text style={[s.pillText, { color: statusColor[o.status] }]}>{statusText[o.status]}</Text>
                </View>
              </View>
              <Text style={s.sub}>
                {shortWhen(o.createdAt)}, {clock(o.createdAt)} · {count} {plural(count, 'товар', 'товара', 'товаров')} ·{' '}
                {money(o.total)}
              </Text>

              {expanded ? (
                <View style={s.details}>
                  {o.items.map((i) => (
                    <View key={`${i.productId}|${i.size}|${i.color}`} style={s.item}>
                      <Text style={s.itemName} numberOfLines={1}>
                        {i.name} · {i.size} · {i.color} × {i.qty}
                      </Text>
                      <Text style={s.itemPrice}>{money(i.price * i.qty)}</Text>
                    </View>
                  ))}
                  <Text style={s.pay}>Оплата: {o.payment}</Text>
                  {o.status === 'paid' ? (
                    <Button title="Отменить заказ" variant="outline" onPress={() => askCancel(o)} style={s.cancel} />
                  ) : null}
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fff' },
  error: { fontSize: 11, color: colors.danger, textAlign: 'center', paddingHorizontal: 20 },
  list: { paddingHorizontal: 20, paddingTop: 8, gap: 10, flexGrow: 1 },
  empty: { alignItems: 'center', paddingTop: 60, paddingHorizontal: 20, gap: 8 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  emptyText: { fontSize: 13, color: colors.muted, textAlign: 'center' },
  card: { backgroundColor: colors.card, borderRadius: 12, padding: 14 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  number: { fontSize: 14, fontWeight: '700', color: colors.text },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderRadius: 10, paddingHorizontal: 8, height: 22 },
  pillText: { fontSize: 11, fontWeight: '600' },
  sub: { fontSize: 12, color: colors.muted, marginTop: 6 },
  details: { marginTop: 12, borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 10, gap: 8 },
  item: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  itemName: { flex: 1, fontSize: 12, color: colors.text },
  itemPrice: { fontSize: 12, fontWeight: '600', color: colors.text },
  pay: { fontSize: 12, color: colors.muted },
  cancel: { height: 40, marginTop: 4 },
});
