import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import SoftField, { soft } from '../components/SoftField';
import TopBar from '../components/TopBar';
import { sessionStore, updatePassword } from '../services/auth';
import { checkNewPassword, checkRepeat } from '../utils/validate';
import type { ScreenProps } from '../types';

export default function SetPassword({ reset, back, params }: ScreenProps) {
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState('');

  const errors = { password: checkNewPassword(password), repeat: checkRepeat(password, repeat) };

  const submit = async () => {
    setTried(true);
    if (errors.password || errors.repeat) return;
    // Без входа в аккаунт (дизайн-сценарий «Новый аккаунт») пароль сохранять некуда — просто идём дальше
    if (!sessionStore.get()) {
      reset('home');
      return;
    }
    setBusy(true);
    setServerError('');
    try {
      await updatePassword(password);
      reset(params?.purpose === 'reset' ? 'chats' : 'home');
    } catch (e) {
      setServerError(e instanceof Error ? e.message : 'Не удалось сохранить пароль.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={s.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <TopBar title={params?.purpose === 'reset' ? 'Новый пароль' : 'Установка пароля'} onBack={back} />

      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.scroll}>
        <Text style={s.hint}>
          Придумайте надёжный пароль: не менее 8 символов, с буквами и цифрами. Не передавайте его другим людям.
        </Text>

        <SoftField
          label="Пароль"
          placeholder="••••••••••••"
          secure
          autoComplete="new-password"
          textContentType="newPassword"
          value={password}
          onChangeText={setPassword}
          error={tried ? errors.password : undefined}
          style={s.field}
        />
        <SoftField
          label="Подтвердите пароль"
          placeholder="••••••••••••"
          secure
          autoComplete="new-password"
          value={repeat}
          onChangeText={setRepeat}
          error={tried ? errors.repeat : undefined}
          style={s.field}
        />

        {serverError ? <Text style={s.error}>{serverError}</Text> : null}

        <Pressable
          style={({ pressed }) => [s.button, pressed && { opacity: 0.85 }]}
          onPress={submit}
          disabled={busy}
          accessibilityRole="button"
        >
          {busy ? <ActivityIndicator color="#fff" /> : <Text style={s.buttonText}>Создать новый пароль</Text>}
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fff' },
  scroll: { paddingHorizontal: 22, paddingTop: 18 },
  hint: { fontSize: 10, lineHeight: 15, color: soft.text, marginBottom: 26 },
  field: { marginBottom: 22 },
  error: { fontSize: 12, color: '#E5484D', textAlign: 'center', marginBottom: 8 },
  button: {
    alignSelf: 'center',
    marginTop: 12,
    height: 46,
    minWidth: 240,
    paddingHorizontal: 32,
    borderRadius: 23,
    backgroundColor: soft.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
