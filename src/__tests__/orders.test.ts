import { cancelOrder, createOrder, demoStatus, ordersStore } from '../services/orders';
import type { Line } from '../store/cart';

const lines: Line[] = [
  { key: 's1|40|Чёрный', productId: 's1', size: '40', color: 'Чёрный', qty: 2 },
  { key: 'dress|M|Белый', productId: 'dress', size: 'M', color: 'Белый', qty: 1 },
];

test('заказ сохраняет состав и сумму', async () => {
  const o = await createOrder(lines, 'Visa •••• 1234');
  expect(o.total).toBe(44);
  expect(o.items.map((i) => i.name)).toEqual(['Потрясающие кроссовки', 'Эффектное платье']);
  expect(ordersStore.get()[0].id).toBe(o.id);
});

test('пустую корзину оформить нельзя', async () => {
  await expect(createOrder([], 'Visa')).rejects.toThrow('Корзина пуста.');
});

test('статус в демо-режиме меняется со временем', () => {
  const o = { id: 'x', number: '1', createdAt: 0, items: [], total: 0, payment: '', status: 'paid' as const };
  expect(demoStatus(o, 30_000)).toBe('paid');
  expect(demoStatus(o, 2 * 60_000)).toBe('shipped');
  expect(demoStatus(o, 10 * 60_000)).toBe('delivered');
  expect(demoStatus({ ...o, status: 'cancelled' }, 10 * 60_000)).toBe('cancelled');
});

test('отменить можно только неотправленный заказ', async () => {
  const o = await createOrder(lines, 'Visa');
  await cancelOrder(o.id);
  expect(ordersStore.get().find((x) => x.id === o.id)?.status).toBe('cancelled');
  await expect(cancelOrder(o.id)).rejects.toThrow(/только/);
});
