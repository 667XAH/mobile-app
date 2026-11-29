import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Button from '../components/Button';
import Field from '../components/Field';
import { money, productById } from '../data/shop';
import { cartCount, cartTotal, clearCart, useCart } from '../store/cart';
import { createOrder } from '../services/orders';
import { colors } from '../theme';
import type { ScreenProps } from '../types';

const steps = ['Корзина', 'Доставка', 'Оплата', 'Проверка'];

type Card = { id: string; brand: string; last4: string };

const brandOf = (num: string) => (num.startsWith('4') ? 'Visa' : num.startsWith('5') ? 'Mastercard' : 'Карта');

export default function Checkout({ back, reset, go }: ScreenProps) {
  const { top, bottom } = useSafeAreaInsets();
  const lines = useCart();
  const total = cartTotal(lines);

  const [step, setStep] = useState(2);
  const [cards, setCards] = useState<Card[]>([
    { id: 'c1', brand: 'Mastercard', last4: '1234' },
    { id: 'c2', brand: 'Visa', last4: '9876' },
  ]);
  const [method, setMethod] = useState<string>('c1');
  const [sameAddress, setSameAddress] = useState(true);
  const [adding, setAdding] = useState(false);
  const [number, setNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [formError, setFormError] = useState('');
  const [orderNo, setOrderNo] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState('');

  const wallet = Platform.OS === 'ios' ? 'Apple Pay' : 'Google Pay';
  const methodLabel =
    method === 'wallet'
      ? wallet
      : (() => {
          const c = cards.find((x) => x.id === method);
          return c ? `${c.brand} •••• ${c.last4}` : '—';
        })();

  const onNumber = (v: string) => {
    const d = v.replace(/\D/g, '').slice(0, 16);
    setNumber(d.replace(/(.{4})/g, '$1 ').trim());
  };

  const onExpiry = (v: string) => {
    const d = v.replace(/\D/g, '').slice(0, 4);
    setExpiry(d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d);
  };

  const saveCard = () => {
    const digits = number.replace(/\s/g, '');
    const month = Number(expiry.slice(0, 2));
    if (digits.length !== 16) return setFormError('Номер карты — 16 цифр.');
    if (expiry.length !== 5 || month < 1 || month > 12) return setFormError('Срок действия в формате ММ/ГГ.');
    const card: Card = { id: `c${Date.now()}`, brand: brandOf(digits), last4: digits.slice(-4) };
    setCards((c) => [...c, card]);
    setMethod(card.id);
    setAdding(false);
    setNumber('');
    setExpiry('');
    setFormError('');
  };

  const pay = async () => {
    setPaying(true);
    setPayError('');
    try {
      const order = await createOrder(lines, methodLabel);
      clearCart();
      setOrderNo(order.number);
    } catch (e) {
      setPayError(e instanceof Error ? e.message : 'Не удалось оформить заказ.');
    } finally {
      setPaying(false);
    }
  };

  const finish = () => reset('shop');

  const onStepPress = (i: number) => {
    if (i === 0) back();
    else if (i < step) setStep(i);
  };

  if (orderNo) {
    return (
      <View style={[s.root, s.doneWrap, { paddingTop: top, paddingBottom: bottom + 16 }]}>
        <View style={s.doneIcon}>
          <Ionicons name="checkmark" size={36} color="#fff" />
        </View>
        <Text style={s.doneTitle}>Заказ оформлен</Text>
        <Text style={s.doneText}>
          Номер заказа № {orderNo}. Мы отправили подтверждение на вашу почту и сообщим, когда заказ передадут в доставку.
        </Text>
        <Button title="Продолжить покупки" onPress={finish} style={{ alignSelf: 'stretch', marginTop: 28 }} />
        <Button
          title="Мои заказы"
          variant="outline"
          onPress={() => {
            reset('shop');
            go('orders');
          }}
          style={{ alignSelf: 'stretch', marginTop: 10 }}
        />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={s.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[s.head, { paddingTop: top + 12 }]}>
        <Pressable onPress={back} hitSlop={10} style={s.side}>
          <Text style={s.cancel}>Отмена</Text>
        </Pressable>
        <Text style={s.title}>Оформление</Text>
        <View style={s.side} />
      </View>

      <View style={s.steps}>
        {steps.map((name, i) => {
          const done = i < step;
          const on = i === step;
          return (
            <Pressable key={name} style={s.stepItem} onPress={() => onStepPress(i)}>
              <View style={[s.stepDot, (done || on) && s.stepDotOn]}>
                {done ? (
                  <Ionicons name="checkmark" size={12} color={colors.primary} />
                ) : (
                  <View style={[s.inner, on && s.innerOn]} />
                )}
              </View>
              <Text style={[s.stepText, on && s.stepTextOn]}>{name}</Text>
            </Pressable>
          );
        })}
      </View>

      <ScrollView contentContainerStyle={s.body} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {step === 2 ? (
          <>
            <Text style={s.h1}>Выберите способ оплаты</Text>
            <Text style={s.sub}>Деньги спишутся только после того, как вы проверите заказ на следующем шаге.</Text>

            <View style={s.group}>
              <Text style={s.groupTitle}>Банковская карта</Text>
              {cards.map((c) => (
                <Pressable key={c.id} onPress={() => setMethod(c.id)} style={[s.option, method === c.id && s.optionOn]}>
                  <View style={{ flex: 1 }}>
                    <Text style={s.optionTitle}>{c.brand}</Text>
                    <Text style={s.optionSub}>•••• •••• •••• {c.last4}</Text>
                  </View>
                  {method === c.id ? <Ionicons name="checkmark" size={18} color={colors.primary} /> : null}
                </Pressable>
              ))}
              <Pressable onPress={() => setAdding(true)} style={s.addCard}>
                <Ionicons name="add" size={14} color={colors.primary} />
                <Text style={s.addText}>Добавить карту</Text>
              </Pressable>

              <Pressable style={s.check} onPress={() => setSameAddress((v) => !v)}>
                <View style={[s.box, sameAddress && s.boxOn]}>
                  {sameAddress ? <Ionicons name="checkmark" size={11} color="#fff" /> : null}
                </View>
                <Text style={s.checkText}>Адрес для счёта совпадает с адресом доставки</Text>
              </Pressable>
            </View>

            <Pressable onPress={() => setMethod('wallet')} style={[s.wallet, method === 'wallet' && s.optionOn]}>
              <View style={[s.radio, method === 'wallet' && s.radioOn]}>
                {method === 'wallet' ? <View style={s.radioDot} /> : null}
              </View>
              <Text style={s.optionTitle}>{wallet}</Text>
            </Pressable>
          </>
        ) : (
          <>
            <Text style={s.h1}>Проверьте заказ</Text>
            <View style={s.summary}>
              {lines.map((l) => {
                const p = productById(l.productId);
                return (
                  <View key={l.key} style={s.sumRow}>
                    <Text style={s.sumName} numberOfLines={1}>
                      {p?.name} × {l.qty}
                    </Text>
                    <Text style={s.sumPrice}>{money((p?.price ?? 0) * l.qty)}</Text>
                  </View>
                );
              })}
              <View style={s.sumLine} />
              <View style={s.sumRow}>
                <Text style={s.sumLabel}>Доставка</Text>
                <Text style={s.sumPrice}>Бесплатно</Text>
              </View>
              <View style={s.sumRow}>
                <Text style={s.sumLabel}>Оплата</Text>
                <Text style={s.sumPrice}>{methodLabel}</Text>
              </View>
              <View style={s.sumRow}>
                <Text style={s.sumLabel}>Товаров</Text>
                <Text style={s.sumPrice}>{cartCount(lines)}</Text>
              </View>
            </View>
          </>
        )}
      </ScrollView>

      <View style={[s.footer, { paddingBottom: bottom + 12 }]}>
        {step === 2 ? (
          <Button title="Продолжить" onPress={() => setStep(3)} disabled={lines.length === 0} />
        ) : (
          <>
            {payError ? <Text style={[s.error, { textAlign: 'center', marginBottom: 8 }]}>{payError}</Text> : null}
            <Button title={`Оплатить ${money(total)}`} onPress={pay} loading={paying} disabled={lines.length === 0} />
          </>
        )}
      </View>

      <Modal visible={adding} transparent animationType="fade" onRequestClose={() => setAdding(false)}>
        <KeyboardAvoidingView style={s.overlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={s.dialog}>
            <Text style={s.dialogTitle}>Новая карта</Text>
            <Field
              label="Номер карты"
              placeholder="0000 0000 0000 0000"
              keyboardType="number-pad"
              value={number}
              onChangeText={onNumber}
              style={{ marginTop: 14 }}
            />
            <Field
              label="Срок действия"
              placeholder="ММ/ГГ"
              keyboardType="number-pad"
              value={expiry}
              onChangeText={onExpiry}
              style={{ marginTop: 12 }}
            />
            {formError ? <Text style={s.error}>{formError}</Text> : null}
            <View style={s.actions}>
              <Button
                title="Отмена"
                variant="outline"
                onPress={() => {
                  setAdding(false);
                  setFormError('');
                }}
                style={s.action}
              />
              <Button title="Сохранить" onPress={saveCard} style={s.action} />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fff' },
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 12 },
  side: { width: 70 },
  cancel: { fontSize: 12, fontWeight: '600', color: colors.primary },
  title: { flex: 1, textAlign: 'center', fontSize: 15, fontWeight: '700', color: colors.text },
  steps: { flexDirection: 'row', paddingHorizontal: 12, paddingVertical: 10 },
  stepItem: { flex: 1, alignItems: 'center', gap: 6 },
  stepDot: { width: 20, height: 20, borderRadius: 10, backgroundColor: '#EEF0F5', alignItems: 'center', justifyContent: 'center' },
  stepDotOn: { backgroundColor: colors.tint },
  inner: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#C3C8D3' },
  innerOn: { backgroundColor: colors.primary },
  stepText: { fontSize: 9, color: colors.muted },
  stepTextOn: { color: colors.text, fontWeight: '700' },
  body: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 20 },
  h1: { fontSize: 15, fontWeight: '700', color: colors.text },
  sub: { fontSize: 11, lineHeight: 16, color: colors.muted, marginTop: 6 },
  group: { marginTop: 18, borderWidth: 1, borderColor: colors.line, borderRadius: 10, padding: 12 },
  groupTitle: { fontSize: 12, fontWeight: '700', color: colors.text, marginBottom: 10 },
  option: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 8, borderWidth: 1, borderColor: colors.line, marginBottom: 8 },
  optionOn: { backgroundColor: colors.tint, borderColor: colors.tintDeep },
  optionTitle: { fontSize: 12, fontWeight: '600', color: colors.text },
  optionSub: { fontSize: 10, color: colors.muted, marginTop: 2 },
  addCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingVertical: 8 },
  addText: { fontSize: 11, fontWeight: '600', color: colors.primary },
  check: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  box: { width: 16, height: 16, borderRadius: 4, borderWidth: 1, borderColor: colors.tintDeep, alignItems: 'center', justifyContent: 'center' },
  boxOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  checkText: { flex: 1, fontSize: 10, color: colors.muted },
  wallet: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12, padding: 14, borderRadius: 10, borderWidth: 1, borderColor: colors.line },
  radio: { width: 16, height: 16, borderRadius: 8, borderWidth: 1, borderColor: colors.tintDeep, alignItems: 'center', justifyContent: 'center' },
  radioOn: { borderColor: colors.primary },
  radioDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary },
  summary: { marginTop: 14, backgroundColor: colors.card, borderRadius: 10, padding: 14, gap: 10 },
  sumRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  sumName: { flex: 1, fontSize: 12, color: colors.text },
  sumLabel: { fontSize: 12, color: colors.muted },
  sumPrice: { fontSize: 12, fontWeight: '600', color: colors.text },
  sumLine: { height: 1, backgroundColor: colors.line },
  footer: { paddingHorizontal: 20, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.line, backgroundColor: '#fff' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28 },
  dialog: { width: '100%', backgroundColor: '#fff', borderRadius: 16, padding: 20 },
  dialogTitle: { textAlign: 'center', fontSize: 15, fontWeight: '700', color: colors.text },
  error: { fontSize: 11, color: colors.danger, marginTop: 10 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 18 },
  action: { flex: 1, height: 42 },
  doneWrap: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28 },
  doneIcon: { width: 76, height: 76, borderRadius: 38, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginBottom: 22 },
  doneTitle: { fontSize: 20, fontWeight: '700', color: colors.text },
  doneText: { fontSize: 13, lineHeight: 19, color: colors.muted, textAlign: 'center', marginTop: 8 },
});
