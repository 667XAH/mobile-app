import AsyncStorage from '@react-native-async-storage/async-storage';
import { clearPersisted, createStore, isStringArray } from '../store/createStore';

const flush = () => new Promise((r) => setTimeout(r, 0));

beforeEach(() => AsyncStorage.clear());

test('значение сохраняется и читается после «перезапуска»', async () => {
  const a = createStore<number[]>([], { key: 'nums' });
  await a.ready;
  a.set([1, 2, 3]);
  await flush();
  expect(await AsyncStorage.getItem('prototype:nums')).toBe('[1,2,3]');

  // Новое хранилище с тем же ключом — как после перезапуска приложения
  const b = createStore<number[]>([], { key: 'nums' });
  await b.ready;
  expect(b.get()).toEqual([1, 2, 3]);
});

test('битые данные с диска не ломают приложение', async () => {
  await AsyncStorage.setItem('prototype:list', '{"not":"an array"}');
  const s = createStore<string[]>(['default'], { key: 'list', revive: (r) => (isStringArray(r) ? r : undefined) });
  await s.ready;
  expect(s.get()).toEqual(['default']);
});

test('изменения до чтения с диска не затираются', async () => {
  await AsyncStorage.setItem('prototype:race', '"с диска"');
  const s = createStore<string>('начальное', { key: 'race' });
  s.set('пользователь успел');
  await s.ready;
  expect(s.get()).toBe('пользователь успел');
});

test('очистка удаляет только данные приложения', async () => {
  await AsyncStorage.setItem('prototype:x', '1');
  await AsyncStorage.setItem('other-lib', '2');
  await clearPersisted();
  expect(await AsyncStorage.getItem('prototype:x')).toBeNull();
  expect(await AsyncStorage.getItem('other-lib')).toBe('2');
});
