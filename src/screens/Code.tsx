import { useEffect, useRef, useState } from 'react';
import type { TextInputInstance } from 'react-native';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Button from '../components/Button';
import { demoCodeFor, OTP_LENGTH, RESEND_SECONDS, resendCode, verifyCode } from '../services/auth';
import { colors, typo } from '../theme';
import type { ScreenProps } from '../types';

export default function Code({ go, reset, back, params }: ScreenProps) {
  const { top, bottom } = useSafeAreaInsets();
  const email = params?.email ?? '';
  const purpose = params?.purpose ?? 'signup';
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [left, setLeft] = useState(RESEND_SECONDS);
  const [demo, setDemo] = useState(() => demoCodeFor(email));
  const input = useRef<TextInputInstance>(null);
  const active = Math.min(value.length, OTP_LENGTH - 1);

  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);

  const submit = async (code = value) => {
    if (code.length < OTP_LENGTH || busy) return;
    setBusy(true);
    setError('');
    try {
      await verifyCode(email, code, purpose);
      if (purpose === 'reset') go('password', { purpose: 'reset' });
      else reset('chats');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Неверный код.');
      setValue('');
      input.current?.focus();
    } finally {
      setBusy(false);
    }
  };

  const onChange = (t: string) => {
    const digits = t.replace(/\D/g, '').slice(0, OTP_LENGTH);
    setValue(digits);
    if (error) setError('');
    // Код отправляется сам, как только введена последняя цифра
    if (digits.length === OTP_LENGTH) submit(digits);
  };

  const resend = async () => {
    if (left > 0) return;
    setError('');
    try {
      await resendCode(email, purpose);
      setDemo(demoCodeFor(email));
      setLeft(RESEND_SECONDS);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось отправить код.');
    }
  };

  const mm = Math.floor(left / 60);
  const ss = String(left % 60).padStart(2, '0');

  return (
    <KeyboardAvoidingView
      style={[s.root, { paddingTop: top + 14 }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Pressable onPress={back} hitSlop={12} style={s.back} accessibilityRole="button" accessibilityLabel="Назад">
        <Ionicons name="chevron-back" size={22} color={colors.text} />
      </Pressable>

      <View style={s.top}>
        <Text style={[typo.title, s.center]} accessibilityRole="header">
          Введите код подтверждения
        </Text>
        <Text style={[typo.sub, s.center, s.sub]}>
          {OTP_LENGTH}-значный код отправлен на{'\n'}
          {email || 'вашу почту'}
        </Text>

        {demo ? (
          <View style={s.demo}>
            <Text style={s.demoText}>Демо-режим: письмо не отправляется. Ваш код — {demo}</Text>
          </View>
        ) : null}

        <Pressable
          style={s.boxes}
          onPress={() => input.current?.focus()}
          accessibilityLabel={`Поле для кода, введено ${value.length} из ${OTP_LENGTH} цифр`}
        >
          {Array.from({ length: OTP_LENGTH }).map((_, i) => (
            <View
              key={i}
              style={[s.box, OTP_LENGTH > 4 && s.boxSmall, i === active && s.boxActive, !!error && s.boxError]}
            >
              <Text style={s.digit}>{value[i] ?? ''}</Text>
            </View>
          ))}
          <TextInput
            ref={input}
            value={value}
            onChangeText={onChange}
            keyboardType="number-pad"
            textContentType="oneTimeCode"
            autoComplete="one-time-code"
            maxLength={OTP_LENGTH}
            autoFocus
            caretHidden
            style={s.hidden}
          />
        </Pressable>

        {error ? (
          <Text style={s.error} accessibilityLiveRegion="polite">
            {error}
          </Text>
        ) : null}
      </View>

      <View style={[s.footer, { paddingBottom: bottom + 16 }]}>
        <Pressable onPress={resend} disabled={left > 0} accessibilityRole="button">
          <Text style={[s.resend, left > 0 && s.resendOff]}>
            {left > 0 ? `Отправить повторно через ${mm}:${ss}` : 'Отправить код повторно'}
          </Text>
        </Pressable>
        <Button
          title="Продолжить"
          disabled={value.length < OTP_LENGTH}
          loading={busy}
          onPress={() => submit()}
        />
        <Text style={s.hint}>Не пришло письмо? Проверьте папку «Спам».</Text>
      </View>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fff', paddingHorizontal: 20 },
  back: { width: 28 },
  top: { flex: 1, paddingTop: 28 },
  center: { textAlign: 'center' },
  sub: { marginTop: 8, marginBottom: 24 },
  demo: { backgroundColor: colors.tint, borderRadius: 10, padding: 10, marginBottom: 20 },
  demoText: { fontSize: 12, color: colors.primary, textAlign: 'center' },
  boxes: { flexDirection: 'row', justifyContent: 'center', gap: 10 },
  box: {
    width: 46,
    height: 46,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxSmall: { width: 42 },
  boxActive: { borderColor: colors.primary },
  boxError: { borderColor: colors.danger },
  digit: { fontSize: 18, fontWeight: '600', color: colors.text },
  hidden: { position: 'absolute', width: '100%', height: '100%', opacity: 0 },
  error: { textAlign: 'center', fontSize: 12, color: colors.danger, marginTop: 14 },
  footer: { gap: 18 },
  resend: { textAlign: 'center', fontSize: 12, fontWeight: '600', color: colors.primary },
  resendOff: { color: colors.muted },
  hint: { textAlign: 'center', fontSize: 11, color: colors.muted },
});
