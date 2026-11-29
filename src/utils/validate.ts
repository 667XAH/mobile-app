// Проверки полей форм. Каждая функция возвращает текст ошибки или undefined, если всё в порядке.

export const MIN_PASSWORD = 8;

export function checkName(v: string): string | undefined {
  const t = v.trim();
  if (!t) return 'Введите имя.';
  if (t.length < 2) return 'Имя слишком короткое.';
  if (t.length > 60) return 'Имя слишком длинное.';
  return undefined;
}

export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());

export function checkEmail(v: string): string | undefined {
  if (!v.trim()) return 'Введите электронную почту.';
  if (!isEmail(v)) return 'Похоже, в адресе ошибка. Пример: name@email.com';
  return undefined;
}

// Для входа достаточно, чтобы пароль был введён: требования к сложности проверяются при регистрации
export const checkLoginPassword = (v: string) => (v ? undefined : 'Введите пароль.');

export function checkNewPassword(v: string): string | undefined {
  if (!v) return 'Придумайте пароль.';
  if (v.length < MIN_PASSWORD) return `Не короче ${MIN_PASSWORD} символов.`;
  if (!/\p{L}/u.test(v) || !/\d/.test(v)) return 'Нужны и буквы, и цифры.';
  return undefined;
}

export const checkRepeat = (password: string, repeat: string) =>
  !repeat ? 'Повторите пароль.' : password !== repeat ? 'Пароли не совпадают.' : undefined;

// 0 — пусто, 1 — слабый, 2 — средний, 3 — надёжный
export function passwordStrength(v: string): 0 | 1 | 2 | 3 {
  if (!v) return 0;
  let score = 0;
  if (v.length >= MIN_PASSWORD) score++;
  if (v.length >= 12) score++;
  if (/\p{Lu}/u.test(v) && /\p{Ll}/u.test(v)) score++;
  if (/\d/.test(v)) score++;
  if (/[^\p{L}\d]/u.test(v)) score++;
  return score <= 2 ? 1 : score <= 3 ? 2 : 3;
}

// Казахстанские и российские номера: +7 и ещё 10 цифр. Принимаем 8 в начале как +7.
export function normalizePhone(v: string): string | undefined {
  let d = v.replace(/\D/g, '');
  if (d.length === 11 && d.startsWith('8')) d = '7' + d.slice(1);
  if (d.length === 10) d = '7' + d;
  return d.length === 11 && d.startsWith('7') ? `+${d}` : undefined;
}

export const checkPhone = (v: string) =>
  !v.trim() ? 'Введите номер телефона.' : normalizePhone(v) ? undefined : 'Номер в формате +7 700 000 00 00.';

// «ДД / ММ / ГГГГ» по мере ввода
export function formatBirthday(v: string) {
  const d = v.replace(/\D/g, '').slice(0, 8);
  const parts = [d.slice(0, 2), d.slice(2, 4), d.slice(4, 8)].filter(Boolean);
  return parts.join(' / ');
}

export function checkBirthday(v: string, now = new Date()): string | undefined {
  const d = v.replace(/\D/g, '');
  if (!d) return 'Введите дату рождения.';
  if (d.length !== 8) return 'Дата в формате ДД / ММ / ГГГГ.';
  const day = Number(d.slice(0, 2));
  const month = Number(d.slice(2, 4));
  const year = Number(d.slice(4, 8));
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return 'Такой даты не существует.';
  }
  if (date > now) return 'Дата рождения не может быть в будущем.';
  let age = now.getFullYear() - year;
  if (now.getMonth() < month - 1 || (now.getMonth() === month - 1 && now.getDate() < day)) age--;
  if (age < 14) return 'Пользоваться приложением можно с 14 лет.';
  if (age > 120) return 'Проверьте год рождения.';
  return undefined;
}

// Ошибки показываем только после первой попытки отправки, чтобы не ругаться на пустую форму сразу
export function firstError(errors: Record<string, string | undefined>) {
  return Object.values(errors).find(Boolean);
}
