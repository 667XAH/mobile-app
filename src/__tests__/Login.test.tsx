import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import Login from '../screens/Login';
import { DEMO_EMAIL, sessionStore, signOut } from '../services/auth';

jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

const nav = () => ({ go: jest.fn(), back: jest.fn(), reset: jest.fn() });

afterEach(() => signOut());

test('пустая форма показывает ошибки и никуда не пускает', async () => {
  const props = nav();
  await render(<Login {...props} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Войти' }));
  expect(await screen.findByText('Введите электронную почту.')).toBeTruthy();
  expect(screen.getByText('Введите пароль.')).toBeTruthy();
  expect(props.reset).not.toHaveBeenCalled();
});

test('демо-вход открывает чаты', async () => {
  const props = nav();
  await render(<Login {...props} />);
  await fireEvent.press(screen.getByText(/Демо-режим/));
  await fireEvent.press(screen.getByRole('button', { name: 'Войти' }));
  await waitFor(() => expect(props.reset).toHaveBeenCalledWith('chats'));
  expect(sessionStore.get()?.email).toBe(DEMO_EMAIL);
});

test('«Забыли пароль?» без почты просит её ввести', async () => {
  const props = nav();
  await render(<Login {...props} />);
  await fireEvent.press(screen.getByText('Забыли пароль?'));
  expect(await screen.findByText(/Введите почту, на которую зарегистрирован аккаунт/)).toBeTruthy();
  expect(props.go).not.toHaveBeenCalled();
});
