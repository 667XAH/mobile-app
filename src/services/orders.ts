import { productById } from '../data/shop';
import { cartTotal, type Line } from '../store/cart';
import { createStore } from '../store/createStore';
import { sessionStore } from './auth';
import { backend } from './config';
import { humanize, sb } from './supabase';

export type OrderStatus = 'paid' | 'shipped' | 'delivered' | 'cancelled';

export type OrderItem = { productId: string; name: string; size: string; color: string; qty: number; price: number };

export type Order = {
  id: string;
  number: string;
  createdAt: number;
  items: OrderItem[];
  total: number;
  payment: string;
  status: OrderStatus;
};

export const statusText: Record<OrderStatus, string> = {
  paid: 'Оплачен',
  shipped: 'В пути',
  delivered: 'Доставлен',
  cancelled: 'Отменён',
};

export const ordersStore = createStore<Order[]>([], {
  key: `orders:${backend}`,
  revive: (r) => (Array.isArray(r) ? (r as Order[]) : undefined),
});
export const useOrders = () => ordersStore.useValue();

export const toItems = (lines: Line[]): OrderItem[] =>
  lines.map((l) => {
    const p = productById(l.productId);
    return { productId: l.productId, name: p?.name ?? l.productId, size: l.size, color: l.color, qty: l.qty, price: p?.price ?? 0 };
  });

// В демо-режиме заказ «едет» сам: через минуту он в пути, через пять — доставлен
export function demoStatus(o: Order, now = Date.now()): OrderStatus {
  if (o.status === 'cancelled') return o.status;
  const age = now - o.createdAt;
  if (age > 5 * 60_000) return 'delivered';
  if (age > 60_000) return 'shipped';
  return 'paid';
}

type OrderRow = {
  id: string;
  number: string;
  created_at: string;
  items: OrderItem[];
  total: number;
  payment: string;
  status: OrderStatus;
};

const fromRow = (r: OrderRow): Order => ({
  id: r.id,
  number: r.number,
  createdAt: new Date(r.created_at).getTime(),
  items: r.items,
  total: Number(r.total),
  payment: r.payment,
  status: r.status,
});

// Оплата здесь — имитация. Настоящий платёж должен проходить через платёжную систему (см. docs/BACKEND.md),
// а заказ — создаваться на сервере только после её подтверждения.
export async function createOrder(lines: Line[], payment: string): Promise<Order> {
  if (lines.length === 0) throw new Error('Корзина пуста.');
  const items = toItems(lines);
  const total = cartTotal(lines);

  if (backend === 'supabase') {
    const user = sessionStore.get();
    if (!user) throw new Error('Войдите в аккаунт, чтобы оформить заказ.');
    const { data, error } = await sb()
      .from('orders')
      .insert({ user_id: user.id, items, total, payment })
      .select('id, number, created_at, items, total, payment, status')
      .single();
    if (error || !data) throw new Error(humanize(error));
    const order = fromRow(data as OrderRow);
    ordersStore.update((l) => [order, ...l]);
    return order;
  }

  await new Promise((r) => setTimeout(r, 600));
  const order: Order = {
    id: `o${Date.now()}`,
    number: String(Math.floor(10000 + Math.random() * 90000)),
    createdAt: Date.now(),
    items,
    total,
    payment,
    status: 'paid',
  };
  ordersStore.update((l) => [order, ...l]);
  return order;
}

export async function refreshOrders(): Promise<void> {
  if (backend === 'local') {
    ordersStore.update((l) => l.map((o) => ({ ...o, status: demoStatus(o) })));
    return;
  }
  const { data, error } = await sb()
    .from('orders')
    .select('id, number, created_at, items, total, payment, status')
    .order('created_at', { ascending: false })
    .limit(50);
  if (error) throw new Error(humanize(error));
  ordersStore.set((data as OrderRow[]).map(fromRow));
}

export async function cancelOrder(id: string): Promise<void> {
  const order = ordersStore.get().find((o) => o.id === id);
  if (!order || order.status !== 'paid') throw new Error('Отменить можно только заказ, который ещё не отправлен.');
  if (backend === 'supabase') {
    const { error } = await sb().rpc('cancel_order', { p_order_id: id });
    if (error) throw new Error(humanize(error));
  }
  ordersStore.update((l) => l.map((o) => (o.id === id ? { ...o, status: 'cancelled' } : o)));
}
