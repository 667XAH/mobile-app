import { Fragment, useEffect, useRef, useState } from 'react';
import type { ScrollViewInstance } from 'react-native';
import {
  ActionSheetIOS,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Avatar from '../components/Avatar';
import {
  ChatMessage,
  deleteFailed,
  openChat,
  retryMessage,
  sendMessage,
  useChats,
  useMessages,
  useTyping,
} from '../services/chat';
import { clock, dayLabel, sameDay } from '../utils/time';
import { colors } from '../theme';
import type { ScreenProps } from '../types';

const MAX_LENGTH = 2000;

export default function Chat({ back, params }: ScreenProps) {
  const { top, bottom } = useSafeAreaInsets();
  const chatId = params?.chatId ?? 'brooke';
  const chat = useChats().find((c) => c.id === chatId);
  const messages = useMessages(chatId);
  const typing = useTyping(chatId);
  const [draft, setDraft] = useState('');
  const [loadError, setLoadError] = useState('');
  const list = useRef<ScrollViewInstance>(null);

  useEffect(() => openChat(chatId, setLoadError), [chatId]);

  const send = () => {
    const text = draft.trim();
    if (!text) return;
    setDraft('');
    sendMessage(chatId, text);
  };

  // Неотправленное сообщение: повторить или удалить
  const onFailed = (m: ChatMessage) => {
    const retry = () => retryMessage(chatId, m.id);
    const remove = () => deleteFailed(chatId, m.id);
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        { options: ['Отправить ещё раз', 'Удалить', 'Отмена'], destructiveButtonIndex: 1, cancelButtonIndex: 2 },
        (i) => (i === 0 ? retry() : i === 1 ? remove() : undefined),
      );
    } else {
      Alert.alert('Сообщение не отправлено', m.text, [
        { text: 'Удалить', style: 'destructive', onPress: remove },
        { text: 'Отмена', style: 'cancel' },
        { text: 'Повторить', onPress: retry },
      ]);
    }
  };

  const name = chat?.name ?? 'Чат';

  return (
    <KeyboardAvoidingView style={s.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[s.head, { paddingTop: top + 10 }]}>
        <Pressable onPress={back} hitSlop={12} style={s.side} accessibilityRole="button" accessibilityLabel="Назад">
          <Ionicons name="chevron-back" size={24} color={colors.primary} />
        </Pressable>
        <View style={s.titleWrap}>
          <Text style={s.title} numberOfLines={1} accessibilityRole="header">
            {name}
          </Text>
          <Text style={[s.status, typing && { color: colors.primary }]}>{typing ? 'печатает…' : 'в сети'}</Text>
        </View>
        <View style={[s.side, { alignItems: 'flex-end' }]}>
          <Avatar size={34} name={name} />
        </View>
      </View>

      {loadError ? (
        <Text style={s.banner}>Не удалось загрузить историю: {loadError}</Text>
      ) : null}

      <ScrollView
        ref={list}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={s.messages}
        onContentSizeChange={() => list.current?.scrollToEnd({ animated: true })}
      >
        {messages.length === 0 && !loadError ? <Text style={s.empty}>Напишите первое сообщение</Text> : null}
        {messages.map((m, i) => {
          const prev = messages[i - 1];
          const newDay = !prev || !sameDay(prev.at, m.at);
          const label = !m.mine && (newDay || !prev || prev.mine) ? m.author ?? name.split(' ')[0] : undefined;
          return (
            <Fragment key={m.id}>
              {newDay ? <Text style={s.day}>{dayLabel(m.at)}</Text> : null}
              <Pressable
                onPress={m.status === 'failed' ? () => onFailed(m) : undefined}
                style={[s.bubble, m.mine ? s.mine : s.theirs, m.status === 'failed' && s.failed]}
                accessibilityLabel={`${m.mine ? 'Вы' : label ?? name}: ${m.text}. ${clock(m.at)}`}
              >
                {label ? <Text style={s.label}>{label}</Text> : null}
                <Text style={[s.text, m.mine && s.onBlue]}>{m.text}</Text>
                <View style={s.meta}>
                  <Text style={[s.time, m.mine && s.onBlueMuted]}>{clock(m.at)}</Text>
                  {m.mine ? (
                    <Ionicons
                      name={m.status === 'sending' ? 'time-outline' : m.status === 'failed' ? 'alert-circle' : 'checkmark-done'}
                      size={12}
                      color={m.status === 'failed' ? '#FFD5D6' : 'rgba(255,255,255,0.8)'}
                    />
                  ) : null}
                </View>
              </Pressable>
              {m.status === 'failed' ? <Text style={s.failedText}>Не отправлено. Нажмите, чтобы повторить</Text> : null}
            </Fragment>
          );
        })}
        {typing ? (
          <View style={[s.bubble, s.theirs, s.typing]}>
            <Text style={s.dots}>• • •</Text>
          </View>
        ) : null}
      </ScrollView>

      <View style={[s.inputRow, { paddingBottom: bottom + 8 }]}>
        <Pressable
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Прикрепить файл"
          onPress={() => Alert.alert('Вложения', 'Отправка фото и файлов появится в следующей версии.')}
        >
          <Ionicons name="add" size={24} color={colors.primary} />
        </Pressable>
        <View style={s.field}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Напишите сообщение…"
            placeholderTextColor="#8C93A3"
            style={s.input}
            onSubmitEditing={send}
            returnKeyType="send"
            maxLength={MAX_LENGTH}
            accessibilityLabel="Текст сообщения"
          />
          {draft.trim() ? (
            <Pressable onPress={send} style={s.send} hitSlop={8} accessibilityRole="button" accessibilityLabel="Отправить">
              <Ionicons name="send" size={13} color="#fff" />
            </Pressable>
          ) : null}
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fff' },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  side: { width: 44 },
  titleWrap: { flex: 1, alignItems: 'center' },
  title: { fontSize: 15, fontWeight: '700', color: colors.text },
  status: { fontSize: 11, color: colors.muted, marginTop: 1 },
  banner: { fontSize: 11, color: colors.danger, textAlign: 'center', paddingHorizontal: 20, paddingBottom: 6 },
  messages: { paddingHorizontal: 16, paddingVertical: 12, gap: 8 },
  empty: { textAlign: 'center', color: colors.muted, fontSize: 13, marginTop: 40 },
  day: { alignSelf: 'center', fontSize: 11, color: colors.muted, marginVertical: 6 },
  bubble: { maxWidth: '78%', borderRadius: 12, paddingVertical: 8, paddingHorizontal: 12 },
  theirs: { alignSelf: 'flex-start', backgroundColor: '#F3F5F9' },
  mine: { alignSelf: 'flex-end', backgroundColor: colors.primary },
  failed: { backgroundColor: '#E86A6E' },
  failedText: { alignSelf: 'flex-end', fontSize: 10, color: colors.danger, marginTop: -4 },
  label: { fontSize: 10, fontWeight: '700', color: colors.text, marginBottom: 2 },
  text: { fontSize: 13, lineHeight: 18, color: colors.text },
  onBlue: { color: '#fff' },
  onBlueMuted: { color: 'rgba(255,255,255,0.75)' },
  meta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 3, marginTop: 2 },
  time: { fontSize: 9, color: colors.muted },
  typing: { paddingVertical: 6 },
  dots: { fontSize: 14, letterSpacing: 1, color: colors.muted },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  field: {
    flex: 1,
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 14,
    paddingRight: 6,
    borderRadius: 20,
    backgroundColor: '#F3F5F9',
  },
  input: { flex: 1, fontSize: 13, color: colors.text, padding: 0 },
  send: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
