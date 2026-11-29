import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Hero from '../components/Hero';
import Field from '../components/Field';
import Button from '../components/Button';
import { AuthError, DEMO_EMAIL, DEMO_PASSWORD, requestPasswordReset, signIn } from '../services/auth';
import { backend } from '../services/config';
import { checkEmail, checkLoginPassword } from '../utils/validate';
import { colors, typo } from '../theme';
import type { ScreenProps } from '../types';

type Errors = { email?: string; password?: string };

export default function Login({ go, reset }: ScreenProps) {
  const { bottom } = useSafeAreaInsets();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState<'login' | 'reset' | null>(null);

  const validate = (e = email, p = password): Errors => ({ email: checkEmail(e), password: checkLoginPassword(p) });

  // После первой попытки ошибки обновляются на лету, пока пользователь исправляет поле
  const onEmail = (v: string) => {
    setEmail(v);
    if (tried) setErrors((x) => ({ ...x, email: checkEmail(v) }));
  };
  const onPassword = (v: string) => {
    setPassword(v);
    if (tried) setErrors((x) => ({ ...x, password: checkLoginPassword(v) }));
  };

  const submit = async () => {
    setTried(true);
    const found = validate();
    setErrors(found);
    if (found.email || found.password) return;
    setBusy('login');
    try {
      await signIn(email, password);
      reset('chats');
    } catch (e) {
      if (e instanceof AuthError && e.needsVerification) {
        go('code', { email: email.trim(), purpose: 'signup' });
        return;
      }
      const message = e instanceof Error ? e.message : 'Не удалось войти.';
      setErrors(e instanceof AuthError && e.field === 'email' ? { email: message } : { password: message });
    } finally {
      setBusy(null);
    }
  };

  const forgot = async () => {
    const problem = checkEmail(email);
    if (problem) {
      setErrors({ email: 'Введите почту, на которую зарегистрирован аккаунт, и нажмите ещё раз.' });
      return;
    }
    setBusy('reset');
    try {
      await requestPasswordReset(email);
      go('code', { email: email.trim(), purpose: 'reset' });
    } catch (e) {
      setErrors({ email: e instanceof Error ? e.message : 'Не удалось отправить код.' });
    } finally {
      setBusy(null);
    }
  };

  const fillDemo = () => {
    setEmail(DEMO_EMAIL);
    setPassword(DEMO_PASSWORD);
    setErrors({});
  };

  // Вход через Google, Apple и Facebook требует ключей в консолях этих компаний — см. docs/BACKEND.md
  const social = (name: string) =>
    Alert.alert(`Вход через ${name}`, 'Появится после настройки провайдера в Supabase. Пока войдите по почте.');

  return (
    <KeyboardAvoidingView style={s.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        bounces={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ flexGrow: 1 }}
        showsVerticalScrollIndicator={false}
      >
        <Hero style={s.hero} />
        <View style={[s.body, { paddingBottom: bottom + 24 }]}>
          <Text style={[typo.title, s.title]} accessibilityRole="header">
            Добро пожаловать!
          </Text>

          {backend === 'local' && (
            <Pressable style={s.demo} onPress={fillDemo} accessibilityRole="button">
              <Ionicons name="information-circle-outline" size={16} color={colors.primary} />
              <Text style={s.demoText}>
                Демо-режим. Нажмите, чтобы подставить {DEMO_EMAIL} / {DEMO_PASSWORD}
              </Text>
            </Pressable>
          )}

          <Field
            placeholder="Электронная почта"
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            textContentType="emailAddress"
            value={email}
            onChangeText={onEmail}
            error={errors.email}
            returnKeyType="next"
            style={s.field}
          />
          <Field
            placeholder="Пароль"
            secure
            autoComplete="current-password"
            textContentType="password"
            value={password}
            onChangeText={onPassword}
            error={errors.password}
            returnKeyType="go"
            onSubmitEditing={submit}
            style={s.field}
          />

          <Pressable onPress={forgot} disabled={!!busy} hitSlop={8} accessibilityRole="button" style={s.forgotWrap}>
            <Text style={s.forgot}>{busy === 'reset' ? 'Отправляем код…' : 'Забыли пароль?'}</Text>
          </Pressable>

          <Button title="Войти" loading={busy === 'login'} disabled={busy === 'reset'} onPress={submit} />

          <Text style={s.member}>
            Нет аккаунта?{' '}
            <Text style={s.link} onPress={() => go('signup')}>
              Зарегистрируйтесь
            </Text>
          </Text>

          <View style={s.divider} />
          <Text style={s.or}>Или продолжить через</Text>

          <View style={s.social}>
            <Pressable
              style={[s.circle, { backgroundColor: '#DB4437' }]}
              onPress={() => social('Google')}
              accessibilityRole="button"
              accessibilityLabel="Войти через Google"
            >
              <Text style={s.letter}>G</Text>
            </Pressable>
            <Pressable
              style={[s.circle, { backgroundColor: '#14171C' }]}
              onPress={() => social('Apple')}
              accessibilityRole="button"
              accessibilityLabel="Войти через Apple"
            >
              <Ionicons name="logo-apple" size={18} color="#fff" />
            </Pressable>
            <Pressable
              style={[s.circle, { backgroundColor: colors.primary }]}
              onPress={() => social('Facebook')}
              accessibilityRole="button"
              accessibilityLabel="Войти через Facebook"
            >
              <Text style={s.letter}>f</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fff' },
  hero: { height: 300 },
  body: { paddingHorizontal: 20, paddingTop: 24 },
  title: { marginBottom: 20 },
  demo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 10,
    backgroundColor: colors.tint,
    marginBottom: 14,
  },
  demoText: { flex: 1, fontSize: 11, lineHeight: 15, color: colors.primary },
  field: { marginBottom: 12 },
  forgotWrap: { alignSelf: 'flex-start', marginBottom: 20 },
  forgot: { fontSize: 12, fontWeight: '600', color: colors.primary },
  member: { textAlign: 'center', fontSize: 12, color: colors.muted, marginTop: 16 },
  link: { color: colors.primary, fontWeight: '700' },
  divider: { height: 1, backgroundColor: colors.line, marginTop: 20, marginBottom: 18 },
  or: { textAlign: 'center', fontSize: 11, color: colors.muted },
  social: { flexDirection: 'row', justifyContent: 'center', gap: 12, marginTop: 14 },
  circle: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  letter: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
