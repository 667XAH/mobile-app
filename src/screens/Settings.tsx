import { useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Avatar from '../components/Avatar';
import Button from '../components/Button';
import TabBar from '../components/TabBar';
import { deleteAccount, signOut, updateName, useUser } from '../services/auth';
import { clearChatCache } from '../services/chat';
import { ordersStore } from '../services/orders';
import { backend, backendLabel } from '../services/config';
import { clearPersisted } from '../store/createStore';
import { clearCart } from '../store/cart';
import { checkName } from '../utils/validate';
import { colors } from '../theme';
import type { IconName, Route, ScreenProps } from '../types';

// Пункты из макета, которые пока ведут на экран «скоро будет»
const soon = ['Уведомления', 'Оформление', 'Язык', 'Конфиденциальность и безопасность'];

const services: { title: string; icon: IconName; route: Route }[] = [
  { title: 'Магазин', icon: 'bag-outline', route: 'shop' },
  { title: 'Мои заказы', icon: 'receipt-outline', route: 'orders' },
  { title: 'События', icon: 'calendar-outline', route: 'events' },
  { title: 'Карта', icon: 'map-outline', route: 'map' },
  { title: 'Погода', icon: 'partly-sunny-outline', route: 'weather' },
  { title: 'Курсы валют', icon: 'cash-outline', route: 'rates' },
  { title: 'Криптовалюты', icon: 'logo-bitcoin', route: 'crypto' },
  { title: 'Статьи', icon: 'newspaper-outline', route: 'articles' },
  { title: 'Все экраны', icon: 'apps-outline', route: 'gallery' },
];

export default function Settings({ go, reset }: ScreenProps) {
  const { top } = useSafeAreaInsets();
  const user = useUser();
  const [confirm, setConfirm] = useState(false);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [nameError, setNameError] = useState('');

  // Чужие данные не должны остаться на телефоне после выхода
  const forgetLocal = () => {
    clearChatCache();
    ordersStore.set([]);
  };

  const logout = async () => {
    setConfirm(false);
    await signOut().catch(() => {});
    forgetLocal();
    reset('login');
  };

  const saveName = async () => {
    const problem = checkName(name);
    if (problem) {
      setNameError(problem);
      return;
    }
    try {
      await updateName(name);
      setEditing(false);
    } catch (e) {
      setNameError(e instanceof Error ? e.message : 'Не удалось сохранить.');
    }
  };

  const askDelete = () =>
    Alert.alert('Удалить аккаунт?', 'Профиль, переписка и история заказов будут удалены без возможности восстановления.', [
      { text: 'Отмена', style: 'cancel' },
      {
        text: 'Удалить навсегда',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteAccount();
            forgetLocal();
            reset('welcome');
          } catch (e) {
            Alert.alert('Не получилось', e instanceof Error ? e.message : '');
          }
        },
      },
    ]);

  const askClear = () =>
    Alert.alert('Очистить данные на устройстве?', 'Корзина, избранное, история поиска и кэш переписки будут удалены.', [
      { text: 'Отмена', style: 'cancel' },
      {
        text: 'Очистить',
        style: 'destructive',
        onPress: async () => {
          await clearPersisted();
          forgetLocal();
          clearCart();
          Alert.alert('Готово', 'Данные на устройстве очищены.');
        },
      },
    ]);

  const editName = () => {
    if (!user) return;
    setName(user.name);
    setNameError('');
    setEditing(true);
  };

  return (
    <View style={s.root}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: top + 14, paddingBottom: 16 }}
      >
        <Text style={s.head} accessibilityRole="header">
          Настройки
        </Text>

        <View style={s.profile}>
          <Pressable onPress={editName} accessibilityRole="button" accessibilityLabel="Изменить имя">
            <Avatar size={82} name={user?.name} />
            {user ? (
              <View style={s.edit}>
                <Ionicons name="pencil" size={10} color="#fff" />
              </View>
            ) : null}
          </Pressable>
          <Text style={s.name}>{user?.name ?? 'Гость'}</Text>
          <Text style={s.handle}>{user?.email ?? 'Вы не вошли в аккаунт'}</Text>
          <Text style={s.mode}>Сервер: {backendLabel}</Text>
        </View>

        <View style={s.list}>
          <Text style={s.caption}>СЕРВИСЫ</Text>
          {services.map((r) => (
            <Pressable key={r.route} style={s.row} onPress={() => go(r.route)} accessibilityRole="button">
              <Ionicons name={r.icon} size={18} color={colors.primary} style={{ marginRight: 12 }} />
              <Text style={s.rowText}>{r.title}</Text>
              <Ionicons name="chevron-forward" size={16} color="#B5BBC7" />
            </Pressable>
          ))}

          <Text style={[s.caption, { marginTop: 22 }]}>АККАУНТ</Text>
          {soon.map((r) => (
            <Pressable key={r} style={s.row} onPress={() => go('empty')} accessibilityRole="button">
              <Text style={s.rowText}>{r}</Text>
              <Ionicons name="chevron-forward" size={16} color="#B5BBC7" />
            </Pressable>
          ))}
          {user ? (
            <Pressable style={s.row} onPress={() => go('password')} accessibilityRole="button">
              <Text style={s.rowText}>Сменить пароль</Text>
              <Ionicons name="chevron-forward" size={16} color="#B5BBC7" />
            </Pressable>
          ) : null}
          <Pressable style={s.row} onPress={() => go('feedback')} accessibilityRole="button">
            <Text style={s.rowText}>Оставить отзыв</Text>
            <Ionicons name="chevron-forward" size={16} color="#B5BBC7" />
          </Pressable>
          <Pressable style={s.row} onPress={askClear} accessibilityRole="button">
            <Text style={s.rowText}>Очистить данные на устройстве</Text>
          </Pressable>

          {user ? (
            <>
              <Pressable style={s.row} onPress={() => setConfirm(true)} accessibilityRole="button">
                <Text style={[s.rowText, { color: colors.danger }]}>Выйти</Text>
              </Pressable>
              {/* Демо-аккаунт встроен в приложение, удалять его незачем */}
              {!(backend === 'local' && user.id === 'demo') ? (
                <Pressable style={s.row} onPress={askDelete} accessibilityRole="button">
                  <Text style={[s.rowText, { color: colors.danger }]}>Удалить аккаунт</Text>
                </Pressable>
              ) : null}
            </>
          ) : (
            <Pressable style={s.row} onPress={() => reset('login')} accessibilityRole="button">
              <Text style={[s.rowText, { color: colors.primary }]}>Войти</Text>
            </Pressable>
          )}
        </View>
      </ScrollView>

      <TabBar active="settings" reset={reset} />

      <Modal visible={confirm} transparent animationType="fade" onRequestClose={() => setConfirm(false)}>
        <View style={s.overlay}>
          <View style={s.dialog}>
            <Text style={s.dialogTitle}>Выход</Text>
            <Text style={s.dialogText}>
              Вы уверены, что хотите выйти? Чтобы снова пользоваться приложением, нужно будет войти в аккаунт.
            </Text>
            <View style={s.actions}>
              <Button title="Отмена" variant="outline" onPress={() => setConfirm(false)} style={s.action} />
              <Button title="Выйти" onPress={logout} style={s.action} />
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={editing} transparent animationType="fade" onRequestClose={() => setEditing(false)}>
        <View style={s.overlay}>
          <View style={s.dialog}>
            <Text style={s.dialogTitle}>Как вас зовут?</Text>
            <TextInput
              value={name}
              onChangeText={(v) => {
                setName(v);
                setNameError('');
              }}
              autoFocus
              maxLength={60}
              accessibilityLabel="Имя"
              style={[s.nameInput, !!nameError && { borderColor: colors.danger }]}
            />
            {nameError ? <Text style={s.nameError}>{nameError}</Text> : null}
            <View style={[s.actions, { marginTop: 16 }]}>
              <Button title="Отмена" variant="outline" onPress={() => setEditing(false)} style={s.action} />
              <Button title="Сохранить" onPress={saveName} style={s.action} />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fff' },
  head: { textAlign: 'center', fontSize: 15, fontWeight: '700', color: colors.text },
  profile: { alignItems: 'center', marginTop: 24, marginBottom: 24 },
  edit: {
    position: 'absolute',
    right: -4,
    bottom: -2,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { fontSize: 16, fontWeight: '700', color: colors.text, marginTop: 12 },
  handle: { fontSize: 12, color: colors.muted, marginTop: 2 },
  mode: { fontSize: 10, color: colors.muted, marginTop: 6 },
  list: { paddingHorizontal: 20 },
  caption: { fontSize: 10, color: colors.muted, letterSpacing: 0.6, marginBottom: 2 },
  row: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  rowText: { fontSize: 14, color: colors.text, flex: 1, paddingRight: 12 },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  dialog: { width: '100%', backgroundColor: '#fff', borderRadius: 16, padding: 20 },
  dialogTitle: { textAlign: 'center', fontSize: 15, fontWeight: '700', color: colors.text },
  dialogText: {
    textAlign: 'center',
    fontSize: 12,
    lineHeight: 17,
    color: colors.muted,
    marginTop: 8,
    marginBottom: 20,
  },
  actions: { flexDirection: 'row', gap: 10 },
  action: { flex: 1, height: 42 },
  nameInput: {
    height: 44,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 10,
    paddingHorizontal: 12,
    marginTop: 14,
    fontSize: 14,
    color: colors.text,
  },
  nameError: { fontSize: 11, color: colors.danger, marginTop: 4 },
});
