import { useRef, useState } from 'react';
import type { ScrollViewInstance } from 'react-native';
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Button from '../components/Button';
import { catalog, money, palette, productById } from '../data/shop';
import { addToCart, toggleWish, useWish } from '../store/cart';
import { colors } from '../theme';
import type { ScreenProps } from '../types';

export default function Product({ go, back, params }: ScreenProps) {
  const { top, bottom } = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const product = productById(params?.productId ?? '') ?? catalog[0];
  const wish = useWish();
  const liked = wish.includes(product.id);

  const [size, setSize] = useState(product.sizes[Math.min(2, product.sizes.length - 1)]);
  const [color, setColor] = useState(palette[0].name);
  const [added, setAdded] = useState(false);
  const [page, setPage] = useState(0);
  const pager = useRef<ScrollViewInstance>(null);

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) =>
    setPage(Math.round(e.nativeEvent.contentOffset.x / width));

  const add = () => {
    addToCart(product.id, size, color);
    setAdded(true);
  };

  return (
    <View style={s.root}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: bottom + 90 }}>
        <View>
          <ScrollView
            ref={pager}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={onScroll}
          >
            {[0, 1, 2, 3, 4].map((i) => (
              <View key={i} style={[s.photo, { width }]}>
                <Ionicons name="image-outline" size={40} color={colors.tintDeep} />
              </View>
            ))}
          </ScrollView>
          <View style={s.dots}>
            {[0, 1, 2, 3, 4].map((i) => (
              <View key={i} style={[s.dot, i === page && s.dotOn]} />
            ))}
          </View>
          <Pressable onPress={back} hitSlop={10} style={[s.close, { top: top + 10 }]}>
            <Ionicons name="close" size={22} color={colors.text} />
          </Pressable>
        </View>

        <View style={s.body}>
          <View style={s.titleRow}>
            <View style={{ flex: 1 }}>
              <Text style={s.name}>{product.name}</Text>
              <Text style={s.price}>{money(product.price)}</Text>
            </View>
            <Pressable onPress={() => toggleWish(product.id)} hitSlop={10}>
              <Ionicons
                name={liked ? 'heart' : 'heart-outline'}
                size={22}
                color={liked ? colors.danger : colors.text}
              />
            </Pressable>
          </View>

          <Text style={s.desc}>{product.desc}</Text>

          <Text style={s.label}>РАЗМЕР</Text>
          <View style={s.chips}>
            {product.sizes.map((z) => (
              <Pressable key={z} onPress={() => setSize(z)} style={[s.chip, size === z && s.chipOn]}>
                <Text style={[s.chipText, size === z && { color: '#fff' }]}>{z}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={s.label}>ЦВЕТ</Text>
          <View style={s.colors}>
            {palette.map((c) => (
              <Pressable
                key={c.name}
                onPress={() => setColor(c.name)}
                style={[s.ring, color === c.name && s.ringOn]}
              >
                <View style={[s.swatch, { backgroundColor: c.hex }]} />
              </Pressable>
            ))}
          </View>
          <Text style={s.colorName}>{color}</Text>
        </View>
      </ScrollView>

      <View style={[s.footer, { paddingBottom: bottom + 12 }]}>
        {added ? (
          <Button title="Перейти в корзину" onPress={() => go('bag')} />
        ) : (
          <Button title="В корзину" onPress={add} />
        )}
        {added ? (
          <Text style={s.note} onPress={add}>
            Добавлено. Нажмите здесь, чтобы положить ещё одну
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fff' },
  photo: { height: 330, backgroundColor: colors.tint, alignItems: 'center', justifyContent: 'center' },
  dots: { position: 'absolute', bottom: 12, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 5 },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.tintDeep },
  dotOn: { backgroundColor: colors.primary },
  close: {
    position: 'absolute',
    left: 16,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: { paddingHorizontal: 20, paddingTop: 20 },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start' },
  name: { fontSize: 18, fontWeight: '700', color: colors.text },
  price: { fontSize: 14, color: colors.muted, marginTop: 4 },
  desc: { fontSize: 12, lineHeight: 18, color: colors.muted, marginTop: 16 },
  label: { fontSize: 10, fontWeight: '700', color: colors.text, letterSpacing: 0.6, marginTop: 22, marginBottom: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minWidth: 36, height: 28, paddingHorizontal: 10, borderRadius: 14, backgroundColor: colors.tint, alignItems: 'center', justifyContent: 'center' },
  chipOn: { backgroundColor: colors.primary },
  chipText: { fontSize: 11, fontWeight: '700', color: colors.primary },
  colors: { flexDirection: 'row', gap: 10 },
  ring: { width: 34, height: 34, borderRadius: 17, borderWidth: 2, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  ringOn: { borderColor: colors.primary },
  swatch: { width: 24, height: 24, borderRadius: 12, borderWidth: 1, borderColor: colors.line },
  colorName: { fontSize: 11, color: colors.muted, marginTop: 8 },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 10, backgroundColor: '#fff' },
  note: { fontSize: 11, color: colors.muted, textAlign: 'center', marginTop: 8 },
});
