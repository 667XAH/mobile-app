import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { backend, supabaseAnonKey, supabaseUrl } from './config';

let client: SupabaseClient | null = null;

// Клиент создаётся только в режиме Supabase и только при первом обращении
export function sb(): SupabaseClient {
  if (backend !== 'supabase') throw new Error('Сервер не подключён: заполните .env по образцу .env.example.');
  if (!client) {
    client = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    });
    // Токен обновляем, только пока приложение на экране — так советует документация Supabase для React Native
    AppState.addEventListener('change', (state) => {
      if (state === 'active') client?.auth.startAutoRefresh();
      else client?.auth.stopAutoRefresh();
    });
  }
  return client;
}

// Ошибки Supabase приходят на английском; переводим самые частые
export function humanize(e: unknown): string {
  const msg = e instanceof Error ? e.message : typeof e === 'object' && e && 'message' in e ? String(e.message) : '';
  const m = msg.toLowerCase();
  if (m.includes('invalid login credentials')) return 'Неверная почта или пароль.';
  if (m.includes('email not confirmed')) return 'Почта не подтверждена. Введите код из письма.';
  if (m.includes('user already registered')) return 'Аккаунт с этой почтой уже есть. Попробуйте войти.';
  if (m.includes('token has expired') || m.includes('otp_expired') || m.includes('invalid otp'))
    return 'Код неверный или устарел. Запросите новый.';
  if (m.includes('rate limit') || m.includes('too many')) return 'Слишком много попыток. Подождите минуту.';
  if (m.includes('password should be')) return 'Пароль слишком простой.';
  if (m.includes('network') || m.includes('fetch')) return 'Нет связи с сервером. Проверьте интернет.';
  return msg || 'Что-то пошло не так. Попробуйте ещё раз.';
}
