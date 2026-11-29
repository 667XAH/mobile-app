// Ключи берутся из файла .env (см. .env.example). Переменные с префиксом EXPO_PUBLIC_ попадают в сборку.
// Ключ anon публичный по задумке Supabase: доступ к данным ограничивают правила RLS в supabase/schema.sql.
export const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
export const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

// Без ключей приложение работает в демо-режиме: аккаунты, переписка и заказы хранятся на устройстве.
export type BackendMode = 'supabase' | 'local';
export const backend: BackendMode = supabaseUrl && supabaseAnonKey ? 'supabase' : 'local';

export const backendLabel = backend === 'supabase' ? 'Supabase' : 'Демо-режим (данные на устройстве)';
