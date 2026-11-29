import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Field from '../components/Field';
import Button from '../components/Button';
import { AuthError, signUp } from '../services/auth';
import {
  checkEmail,
  checkName,
  checkNewPassword,
  checkRepeat,
  firstError,
  passwordStrength,
} from '../utils/validate';
import { colors, typo } from '../theme';
import type { ScreenProps } from '../types';

export default function SignUp({ go, back }: ScreenProps) {
  const { top, bottom } = useSafeAreaInsets();
  const [agree, setAgree] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', repeat: '' });
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState<{ field?: string; text: string } | null>(null);

  const errors = {
    name: checkName(form.name),
    email: checkEmail(form.email),
    password: checkNewPassword(form.password),
    repeat: checkRepeat(form.password, form.repeat),
  };
  const shown = (k: keyof typeof errors) =>
    (tried ? errors[k] : undefined) ?? (serverError?.field === k ? serverError.text : undefined);
  const set = (k: keyof typeof form) => (v: string) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (serverError?.field === k) setServerError(null);
  };
  const strength = passwordStrength(form.password);

  const submit = async () => {
    setTried(true);
    if (firstError(errors)) return;
    setBusy(true);
    setServerError(null);
    try {
      await signUp(form.name, form.email, form.password);
      go('code', { email: form.email.trim(), purpose: 'signup' });
    } catch (e) {
      setServerError({
        field: e instanceof AuthError ? e.field : undefined,
        text: e instanceof Error ? e.message : 'Не удалось зарегистрироваться.',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={s.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[s.scroll, { paddingTop: top + 14, paddingBottom: bottom + 24 }]}
        showsVerticalScrollIndicator={false}
      >
        <Pressable onPress={back} hitSlop={12} style={s.back} accessibilityRole="button" accessibilityLabel="Назад">
          <Ionicons name="chevron-back" size={22} color={colors.text} />
        </Pressable>

        <Text style={typo.title}>Регистрация</Text>
        <Text style={[typo.sub, s.sub]}>Создайте аккаунт, чтобы начать</Text>

        <Field
          label="Имя"
          placeholder="Как вас зовут"
          autoComplete="name"
          value={form.name}
          onChangeText={set('name')}
          error={shown('name')}
          style={s.field}
        />
        <Field
          label="Электронная почта"
          placeholder="name@email.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          value={form.email}
          onChangeText={set('email')}
          error={shown('email')}
          style={s.field}
        />
        <Field
          label="Пароль"
          placeholder="Не короче 8 символов, буквы и цифры"
          secure
          autoComplete="new-password"
          textContentType="newPassword"
          value={form.password}
          onChangeText={set('password')}
          error={shown('password')}
          style={s.fieldTight}
        />
        {form.password ? (
          <View style={s.meter} accessibilityLabel={`Надёжность пароля: ${strengthText[strength]}`}>
            {[1, 2, 3].map((i) => (
              <View key={i} style={[s.bar, i <= strength && { backgroundColor: strengthColor[strength] }]} />
            ))}
            <Text style={[s.meterText, { color: strengthColor[strength] }]}>{strengthText[strength]}</Text>
          </View>
        ) : null}
        <Field
          placeholder="Повторите пароль"
          secure
          autoComplete="new-password"
          value={form.repeat}
          onChangeText={set('repeat')}
          error={shown('repeat')}
          style={s.field}
        />
        {serverError && !serverError.field ? <Text style={s.server}>{serverError.text}</Text> : null}

        <Pressable
          style={s.agree}
          onPress={() => setAgree((a) => !a)}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: agree }}
        >
          <View style={[s.check, agree && s.checkOn]}>
            {agree && <Ionicons name="checkmark" size={12} color="#fff" />}
          </View>
          <Text style={s.agreeText}>
            Я прочитал(а) и принимаю <Text style={s.link}>Условия использования</Text> и{' '}
            <Text style={s.link}>Политику конфиденциальности</Text>.
          </Text>
        </Pressable>

        <Button title="Зарегистрироваться" disabled={!agree} loading={busy} onPress={submit} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const strengthText = ['', 'Слабый пароль', 'Средний пароль', 'Надёжный пароль'];
const strengthColor = [colors.muted, colors.danger, '#E8A33D', '#2FA36B'];

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fff' },
  scroll: { paddingHorizontal: 20 },
  back: { width: 28, marginBottom: 14 },
  sub: { marginTop: 6, marginBottom: 24 },
  field: { marginBottom: 16 },
  fieldTight: { marginBottom: 8 },
  meter: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 10 },
  bar: { flex: 1, height: 4, borderRadius: 2, backgroundColor: colors.line },
  meterText: { fontSize: 11, marginLeft: 6, minWidth: 100 },
  server: { fontSize: 12, color: colors.danger, marginBottom: 12 },
  agree: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginTop: 4, marginBottom: 24 },
  check: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#C3C9D6',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  checkOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  agreeText: { flex: 1, fontSize: 12, lineHeight: 17, color: colors.muted },
  link: { color: colors.primary, fontWeight: '600' },
});
