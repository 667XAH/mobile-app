import { createStore, isStringArray } from './createStore';
import { productById } from '../data/shop';

export type Line = {
  key: string;
  productId: string;
  size: string;
  color: string;
  qty: number;
};

// В корзине сразу лежит набор из макета, чтобы экран не был пустым
const initial: Line[] = [
  { key: 'tshirt|M|Чёрный', productId: 'tshirt', size: 'M', color: 'Чёрный', qty: 1 },
  { key: 'pants|42|Синий', productId: 'pants', size: '42', color: 'Синий', qty: 1 },
  { key: 'dress|L|Клетка', productId: 'dress', size: 'L', color: 'Клетка', qty: 1 },
  { key: 'jacket|M|Синий', productId: 'jacket', size: 'M', color: 'Синий', qty: 1 },
  { key: 'boots|39|Зелёный', productId: 'boots', size: '39', color: 'Зелёный', qty: 1 },
];

const isLine = (v: unknown): v is Line => {
  const l = v as Line;
  return (
    !!l &&
    typeof l.key === 'string' &&
    typeof l.productId === 'string' &&
    typeof l.size === 'string' &&
    typeof l.color === 'string' &&
    typeof l.qty === 'number' &&
    l.qty > 0
  );
};

// Корзина и избранное сохраняются на устройстве. Товары, которых больше нет в каталоге, отбрасываются.
export const cartStore = createStore<Line[]>(initial, {
  key: 'cart',
  revive: (raw) =>
    Array.isArray(raw) ? raw.filter(isLine).filter((l) => productById(l.productId)) : undefined,
});
export const wishStore = createStore<string[]>([], {
  key: 'wish',
  revive: (raw) => (isStringArray(raw) ? raw : undefined),
});

export const useCart = () => cartStore.useValue();
export const useWish = () => wishStore.useValue();

export function addToCart(productId: string, size: string, color: string) {
  const key = `${productId}|${size}|${color}`;
  const lines = cartStore.get();
  if (lines.some((l) => l.key === key)) {
    cartStore.set(lines.map((l) => (l.key === key ? { ...l, qty: l.qty + 1 } : l)));
  } else {
    cartStore.set([...lines, { key, productId, size, color, qty: 1 }]);
  }
}

export function changeQty(key: string, delta: number) {
  cartStore.set(
    cartStore
      .get()
      .map((l) => (l.key === key ? { ...l, qty: l.qty + delta } : l))
      .filter((l) => l.qty > 0),
  );
}

export function clearCart() {
  cartStore.set([]);
}

export function toggleWish(id: string) {
  const list = wishStore.get();
  wishStore.set(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
}

export const cartCount = (lines: Line[]) => lines.reduce((n, l) => n + l.qty, 0);

export const cartTotal = (lines: Line[]) =>
  lines.reduce((sum, l) => sum + (productById(l.productId)?.price ?? 0) * l.qty, 0);
