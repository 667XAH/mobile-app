import { addToCart, cartCount, cartStore, cartTotal, changeQty, clearCart, toggleWish, wishStore } from '../store/cart';

beforeEach(() => clearCart());

test('добавление одинакового товара увеличивает количество', () => {
  addToCart('s1', '40', 'Чёрный');
  addToCart('s1', '40', 'Чёрный');
  addToCart('s1', '41', 'Чёрный');
  const lines = cartStore.get();
  expect(lines).toHaveLength(2);
  expect(cartCount(lines)).toBe(3);
  expect(cartTotal(lines)).toBe(36);
});

test('количество 0 убирает строку', () => {
  addToCart('dress', 'M', 'Белый');
  changeQty('dress|M|Белый', -1);
  expect(cartStore.get()).toHaveLength(0);
});

test('избранное переключается', () => {
  toggleWish('s2');
  expect(wishStore.get()).toContain('s2');
  toggleWish('s2');
  expect(wishStore.get()).not.toContain('s2');
});
