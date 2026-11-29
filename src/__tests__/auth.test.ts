import {
  AuthError,
  DEMO_EMAIL,
  DEMO_PASSWORD,
  demoCodeFor,
  deleteAccount,
  requestPasswordReset,
  sessionStore,
  signIn,
  signOut,
  signUp,
  updatePassword,
  verifyCode,
} from '../services/auth';
import { backend } from '../services/config';

jest.setTimeout(10000);

test('без ключей работает демо-режим', () => {
  expect(backend).toBe('local');
});

test('вход в демо-аккаунт', async () => {
  const user = await signIn(DEMO_EMAIL, DEMO_PASSWORD);
  expect(user.email).toBe(DEMO_EMAIL);
  expect(sessionStore.get()?.id).toBe('demo');
  await signOut();
  expect(sessionStore.get()).toBeNull();
});

test('неверный пароль', async () => {
  await expect(signIn(DEMO_EMAIL, 'wrong')).rejects.toThrow('Неверная почта или пароль.');
});

test('регистрация → код → вход', async () => {
  await signUp('Аня', 'Anya@Mail.kz', 'пароль123');
  // до подтверждения войти нельзя, экран входа должен открыть ввод кода
  const err = await signIn('anya@mail.kz', 'пароль123').catch((e: unknown) => e);
  expect(err).toBeInstanceOf(AuthError);
  expect((err as AuthError).needsVerification).toBe(true);

  await expect(verifyCode('anya@mail.kz', '0000x', 'signup')).rejects.toThrow(/Неверный код/);
  const code = demoCodeFor('anya@mail.kz')!;
  expect(code).toMatch(/^\d{4}$/);
  const user = await verifyCode('anya@mail.kz', code, 'signup');
  expect(user.name).toBe('Аня');
  await signOut();

  await expect(signUp('Аня', 'anya@mail.kz', 'другой1')).rejects.toThrow(/уже есть/);
  expect((await signIn('ANYA@mail.kz', 'пароль123')).email).toBe('anya@mail.kz');
  await signOut();
});

test('сброс пароля по коду и удаление аккаунта', async () => {
  await signUp('Боб', 'bob@mail.kz', 'старый123');
  await verifyCode('bob@mail.kz', demoCodeFor('bob@mail.kz')!, 'signup');
  await signOut();

  await expect(requestPasswordReset('nobody@mail.kz')).rejects.toThrow(/не найден/);
  await requestPasswordReset('bob@mail.kz');
  await verifyCode('bob@mail.kz', demoCodeFor('bob@mail.kz')!, 'reset');
  await updatePassword('новый1234');
  await signOut();
  await expect(signIn('bob@mail.kz', 'старый123')).rejects.toThrow();
  await signIn('bob@mail.kz', 'новый1234');

  await deleteAccount();
  expect(sessionStore.get()).toBeNull();
  await expect(signIn('bob@mail.kz', 'новый1234')).rejects.toThrow();
});
