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
import ProductCard from '../components/ProductCard';
import ShopTabs from '../components/ShopTabs';
import { forYou, productById, summer } from '../data/shop';
import { cartCount, toggleWish, useCart, useWish } from '../store/cart';
import { colors } from '../theme';
import type { ScreenProps } from '../types';

const banners = 5;

export default function Shop({ go, reset }: ScreenProps) {
  const { top } = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const lines = useCart();
  const wish = useWish();
  const count = cartCount(lines);
  const [page, setPage] = useState(0);
  const [onlyLiked, setOnlyLiked] = useState(false);
  const pager = useRef<ScrollViewInstance>(null);

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) =>
    setPage(Math.round(e.nativeEvent.contentOffset.x / width));

  const list = (ids: string[]) =>
    ids.map((id) => productById(id)).filter((p): p is NonNullable<typeof p> => !!p);

  return (
    <View style={s.root}>
      <View style={[s.head, { paddingTop: top + 12 }]}>
        <Pressable onPress={() => go('search')} hitSlop={10}>
          <Ionicons name="search" size={22} color={colors.text} />
        </Pressable>
        <View style={s.headRight}>
          <Pressable onPress={() => setOnlyLiked((v) => !v)} hitSlop={10}>
            <Ionicons name={onlyLiked ? 'heart' : 'heart-outline'} size={22} color={onlyLiked ? colors.danger : colors.text} />
          </Pressable>
          <Pressable onPress={() => go('bag')} hitSlop={10}>
            <Ionicons name="bag-outline" size={22} color={colors.text} />
            {count > 0 && (
              <View style={s.badge}>
                <Text style={s.badgeText}>{count}</Text>
              </View>
            )}
          </Pressable>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
        {onlyLiked ? (
          <View style={{ paddingTop: 8 }}>
            <Section title="Избранное" onMore={() => setOnlyLiked(false)} more="Все товары" />
            {wish.length === 0 ? (
              <Text style={s.hint}>Нажмите на сердечко у товара, и он появится здесь.</Text>
            ) : (
              <View style={s.grid}>
                {list(wish).map((p) => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    liked
                    onLike={() => toggleWish(p.id)}
                    onPress={() => go('product', { productId: p.id })}
                  />
                ))}
              </View>
            )}
          </View>
        ) : (
        <>
        <View>
          <ScrollView
            ref={pager}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={onScroll}
          >
            {Array.from({ length: banners }).map((_, i) => (
              <Pressable key={i} onPress={() => go('search')} style={[s.banner, { width }]}>
                <Ionicons name="image-outline" size={34} color={colors.tintDeep} />
              </Pressable>
            ))}
          </ScrollView>
          <View style={s.dots}>
            {Array.from({ length: banners }).map((_, i) => (
              <View key={i} style={[s.dot, i === page && s.dotOn]} />
            ))}
          </View>
        </View>

        <Section title="Подобрано для вас" onMore={() => go('search')} />
        <View style={s.grid}>
          {list(forYou).map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              liked={wish.includes(p.id)}
              onLike={() => toggleWish(p.id)}
              onPress={() => go('product', { productId: p.id })}
            />
          ))}
        </View>

        <Section title="Для лета" onMore={() => go('results')} />
        <View style={s.grid}>
          {list(summer).map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              liked={wish.includes(p.id)}
              onLike={() => toggleWish(p.id)}
              onPress={() => go('product', { productId: p.id })}
            />
          ))}
        </View>
        </>
        )}
      </ScrollView>

      <ShopTabs active="shop" reset={reset} />
    </View>
  );
}

function Section({ title, onMore, more = 'Ещё' }: { title: string; onMore: () => void; more?: string }) {
  return (
    <View style={s.section}>
      <Text style={s.sectionTitle}>{title}</Text>
      <Pressable onPress={onMore} hitSlop={8}>
        <Text style={s.more}>{more}</Text>
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fff' },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 12 },
  headRight: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  badge: {
    position: 'absolute',
    top: -6,
    right: -8,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 4,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontSize: 9, fontWeight: '700', color: '#fff' },
  banner: { height: 190, backgroundColor: colors.tint, alignItems: 'center', justifyContent: 'center' },
  dots: { position: 'absolute', bottom: 10, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 5 },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.tintDeep },
  dotOn: { backgroundColor: colors.primary },
  section: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, marginTop: 22, marginBottom: 12 },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  hint: { fontSize: 13, color: colors.muted, paddingHorizontal: 20, lineHeight: 19 },
  more: { fontSize: 11, color: colors.primary, fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingHorizontal: 20 },
});
