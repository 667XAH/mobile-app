import {
  checkBirthday,
  checkEmail,
  checkName,
  checkNewPassword,
  checkPhone,
  checkRepeat,
  formatBirthday,
  normalizePhone,
  passwordStrength,
} from '../utils/validate';

describe('проверка полей', () => {
  test('почта', () => {
    expect(checkEmail('')).toBeDefined();
    expect(checkEmail('name@')).toBeDefined();
    expect(checkEmail('name@mail')).toBeDefined();
    expect(checkEmail(' name@mail.kz ')).toBeUndefined();
  });

  test('имя', () => {
    expect(checkName('  ')).toBeDefined();
    expect(checkName('А')).toBeDefined();
    expect(checkName('Аня')).toBeUndefined();
  });

  test('новый пароль: длина, буквы и цифры', () => {
    expect(checkNewPassword('')).toBeDefined();
    expect(checkNewPassword('abc12')).toMatch(/8/);
    expect(checkNewPassword('abcdefgh')).toMatch(/цифры/);
    expect(checkNewPassword('12345678')).toMatch(/цифры/);
    expect(checkNewPassword('пароль123')).toBeUndefined();
  });

  test('повтор пароля', () => {
    expect(checkRepeat('a', '')).toBeDefined();
    expect(checkRepeat('a', 'b')).toMatch(/не совпадают/);
    expect(checkRepeat('a', 'a')).toBeUndefined();
  });

  test('надёжность пароля растёт', () => {
    expect(passwordStrength('')).toBe(0);
    expect(passwordStrength('abc')).toBe(1);
    expect(passwordStrength('Abcdefgh1')).toBe(2);
    expect(passwordStrength('Abcdefgh1234!')).toBe(3);
  });

  test('телефон +7', () => {
    expect(normalizePhone('8 700 123 45 67')).toBe('+77001234567');
    expect(normalizePhone('+7 (700) 123-45-67')).toBe('+77001234567');
    expect(normalizePhone('7001234567')).toBe('+77001234567');
    expect(normalizePhone('12345')).toBeUndefined();
    expect(checkPhone('')).toBeDefined();
  });

  test('дата рождения', () => {
    const now = new Date(2026, 10, 29);
    expect(formatBirthday('01022000')).toBe('01 / 02 / 2000');
    expect(checkBirthday('31 / 02 / 2000', now)).toMatch(/не существует/);
    expect(checkBirthday('01 / 01 / 2030', now)).toMatch(/будущем/);
    expect(checkBirthday('01 / 01 / 2020', now)).toMatch(/14/);
    expect(checkBirthday('01 / 01 / 1990', now)).toBeUndefined();
    expect(checkBirthday('01 / 01', now)).toBeDefined();
  });
});
