import type { User as SupabaseUser } from '@supabase/supabase-js';
import { createStore } from '../store/createStore';
import { backend } from './config';
import { humanize, sb } from './supabase';

export type User = { id: string; name: string; email: string };

export class AuthError extends Error {
  // Поле формы, к которому относится ошибка, — чтобы подсветить именно его
  field?: 'email' | 'password' | 'code' | 'name';
  // Почта ещё не подтверждена: экрану входа стоит открыть ввод кода
  needsVerification?: boolean;
  constructor(message: string, field?: AuthError['field'], needsVerification = false) {
    super(message);
    this.field = field;
    this.needsVerification = needsVerification;
  }
}

// Длина кода подтверждения: Supabase по умолчанию присылает 6 цифр, демо-режим — 4
export const OTP_LENGTH = backend === 'supabase' ? 6 : 4;
export const RESEND_SECONDS = 60;

const isUser = (v: unknown): v is User => {
  const u = v as User;
  return !!u && typeof u.id === 'string' && typeof u.name === 'string' && typeof u.email === 'string';
};

// Кто сейчас вошёл. Сохраняется, чтобы после перезапуска не входить заново.
export const sessionStore = createStore<User | null>(null, {
  key: 'session',
  revive: (raw) => (raw === null || isUser(raw) ? raw : undefined),
});
export const useUser = () => sessionStore.useValue();

const norm = (email: string) => email.trim().toLowerCase();

/* ───────────── Демо-режим: «сервер» живёт в памяти телефона ───────────── */

type LocalAccount = User & { hash: string; verified: boolean };

// Не криптография: в демо-режиме пароль лишь не хранится открытым текстом. Настоящую защиту даёт Supabase.
export function demoHash(s: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16);
}

export const DEMO_EMAIL = 'demo@prototype.app';
export const DEMO_PASSWORD = 'demo1234';

const demoAccount: LocalAccount = {
  id: 'demo',
  name: 'Лукас Скотт',
  email: DEMO_EMAIL,
  hash: demoHash(DEMO_PASSWORD),
  verified: true,
};

export const accountsStore = createStore<Record<string, LocalAccount>>(
  { [DEMO_EMAIL]: demoAccount },
  {
    key: 'accounts',
    revive: (raw) => (raw && typeof raw === 'object' ? { [DEMO_EMAIL]: demoAccount, ...(raw as object) } : undefined),
  },
);

// Коды подтверждения демо-режима: почта → код. Код показывается прямо на экране ввода.
const pendingCodes = new Map<string, string>();
const newCode = () => String(Math.floor(Math.random() * 10 ** OTP_LENGTH)).padStart(OTP_LENGTH, '0');

// Подсказка для экрана ввода кода в демо-режиме (в режиме Supabase всегда undefined)
export const demoCodeFor = (email: string) => (backend === 'local' ? pendingCodes.get(norm(email)) : undefined);

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const publicUser = ({ id, name, email }: LocalAccount): User => ({ id, name, email });

/* ───────────── Supabase ───────────── */

const fromSupabase = (u: SupabaseUser): User => ({
  id: u.id,
  email: u.email ?? '',
  name: (u.user_metadata?.name as string | undefined) || (u.email ?? '').split('@')[0],
});

let listening = false;

// Вызывается один раз при запуске: держит sessionStore в согласии с сессией Supabase
export async function initAuth() {
  if (backend !== 'supabase' || listening) return;
  listening = true;
  const { data } = await sb().auth.getSession();
  sessionStore.set(data.session ? fromSupabase(data.session.user) : null);
  sb().auth.onAuthStateChange((_event, session) => {
    sessionStore.set(session ? fromSupabase(session.user) : null);
  });
}

/* ───────────── Общий интерфейс для экранов ───────────── */

export type CodePurpose = 'signup' | 'reset';

export async function signUp(name: string, email: string, password: string): Promise<void> {
  const mail = norm(email);
  if (backend === 'supabase') {
    const { data, error } = await sb().auth.signUp({ email: mail, password, options: { data: { name: name.trim() } } });
    if (error) throw new AuthError(humanize(error), 'email');
    // Если в Supabase выключено подтверждение почты, сессия приходит сразу
    if (data.session) sessionStore.set(fromSupabase(data.session.user));
    return;
  }
  await wait(400);
  const existing = accountsStore.get()[mail];
  if (existing?.verified) throw new AuthError('Аккаунт с этой почтой уже есть. Попробуйте войти.', 'email');
  const account: LocalAccount = { id: `u${Date.now()}`, name: name.trim(), email: mail, hash: demoHash(password), verified: false };
  accountsStore.update((a) => ({ ...a, [mail]: account }));
  pendingCodes.set(mail, newCode());
}

export async function verifyCode(email: string, code: string, purpose: CodePurpose): Promise<User> {
  const mail = norm(email);
  if (backend === 'supabase') {
    const { data, error } = await sb().auth.verifyOtp({
      email: mail,
      token: code,
      type: purpose === 'signup' ? 'signup' : 'email',
    });
    if (error || !data.user) throw new AuthError(humanize(error), 'code');
    const user = fromSupabase(data.user);
    sessionStore.set(user);
    return user;
  }
  await wait(300);
  if (pendingCodes.get(mail) !== code) throw new AuthError('Неверный код. Проверьте цифры или запросите новый.', 'code');
  pendingCodes.delete(mail);
  const account = accountsStore.get()[mail];
  if (!account) throw new AuthError('Аккаунт не найден.', 'code');
  accountsStore.update((a) => ({ ...a, [mail]: { ...account, verified: true } }));
  const user = publicUser(account);
  sessionStore.set(user);
  return user;
}

export async function resendCode(email: string, purpose: CodePurpose): Promise<void> {
  const mail = norm(email);
  if (backend === 'supabase') {
    const { error } =
      purpose === 'signup'
        ? await sb().auth.resend({ type: 'signup', email: mail })
        : await sb().auth.signInWithOtp({ email: mail, options: { shouldCreateUser: false } });
    if (error) throw new AuthError(humanize(error), 'code');
    return;
  }
  await wait(300);
  pendingCodes.set(mail, newCode());
}

export async function signIn(email: string, password: string): Promise<User> {
  const mail = norm(email);
  if (backend === 'supabase') {
    const { data, error } = await sb().auth.signInWithPassword({ email: mail, password });
    if (error?.code === 'email_not_confirmed') throw new AuthError(humanize(error), 'email', true);
    if (error || !data.user) throw new AuthError(humanize(error), 'password');
    const user = fromSupabase(data.user);
    sessionStore.set(user);
    return user;
  }
  await wait(400);
  const account = accountsStore.get()[mail];
  if (!account || account.hash !== demoHash(password)) throw new AuthError('Неверная почта или пароль.', 'password');
  if (!account.verified) {
    pendingCodes.set(mail, newCode());
    throw new AuthError('Почта не подтверждена. Введите код из письма.', 'email', true);
  }
  const user = publicUser(account);
  sessionStore.set(user);
  return user;
}

// Сброс пароля: на почту приходит код, после него можно задать новый пароль
export async function requestPasswordReset(email: string): Promise<void> {
  const mail = norm(email);
  if (backend === 'supabase') {
    const { error } = await sb().auth.signInWithOtp({ email: mail, options: { shouldCreateUser: false } });
    if (error) throw new AuthError(humanize(error), 'email');
    return;
  }
  await wait(300);
  if (!accountsStore.get()[mail]) throw new AuthError('Аккаунт с такой почтой не найден.', 'email');
  pendingCodes.set(mail, newCode());
}

export async function updatePassword(password: string): Promise<void> {
  if (backend === 'supabase') {
    const { error } = await sb().auth.updateUser({ password });
    if (error) throw new AuthError(humanize(error), 'password');
    return;
  }
  await wait(300);
  const user = sessionStore.get();
  if (!user) throw new AuthError('Сначала войдите в аккаунт.');
  const mail = norm(user.email);
  accountsStore.update((a) => ({ ...a, [mail]: { ...a[mail], hash: demoHash(password) } }));
}

export async function updateName(name: string): Promise<void> {
  const user = sessionStore.get();
  if (!user) return;
  if (backend === 'supabase') {
    const { error } = await sb().auth.updateUser({ data: { name: name.trim() } });
    if (error) throw new AuthError(humanize(error), 'name');
    await sb().from('profiles').update({ name: name.trim() }).eq('id', user.id);
  } else {
    const mail = norm(user.email);
    accountsStore.update((a) => (a[mail] ? { ...a, [mail]: { ...a[mail], name: name.trim() } } : a));
  }
  sessionStore.set({ ...user, name: name.trim() });
}

export async function signOut(): Promise<void> {
  if (backend === 'supabase') await sb().auth.signOut();
  sessionStore.set(null);
}

// App Store требует, чтобы аккаунт можно было удалить из самого приложения
export async function deleteAccount(): Promise<void> {
  const user = sessionStore.get();
  if (!user) return;
  if (backend === 'supabase') {
    const { error } = await sb().rpc('delete_own_account');
    if (error) throw new AuthError(humanize(error));
    await sb().auth.signOut();
  } else if (user.email !== DEMO_EMAIL) {
    const mail = norm(user.email);
    accountsStore.update((a) => {
      const next = { ...a };
      delete next[mail];
      return next;
    });
  }
  sessionStore.set(null);
}
