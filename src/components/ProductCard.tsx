import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';
import { money, Product } from '../data/shop';

type Props = {
  product: Product;
  onPress: () => void;
  liked?: boolean;
  onLike?: () => void;
  width?: number | `${number}%`;
};

export default function ProductCard({ product, onPress, liked, onLike, width = '47.8%' }: Props) {
  return (
    <Pressable onPress={onPress} style={[s.card, { width }]}>
      <View style={s.img}>
        <Ionicons name="image-outline" size={26} color={colors.tintDeep} />
        {onLike ? (
          <Pressable onPress={onLike} hitSlop={8} style={s.like}>
            <Ionicons
              name={liked ? 'heart' : 'heart-outline'}
              size={14}
              color={liked ? colors.danger : colors.muted}
            />
          </Pressable>
        ) : null}
      </View>
      <Text style={s.name} numberOfLines={1}>
        {product.name}
      </Text>
      <Text style={s.price}>{money(product.price)}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: 10, overflow: 'hidden', paddingBottom: 10 },
  img: { height: 100, backgroundColor: colors.tint, alignItems: 'center', justifyContent: 'center' },
  like: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { fontSize: 11, color: colors.text, marginTop: 10, paddingHorizontal: 10 },
  price: { fontSize: 12, fontWeight: '700', color: colors.text, marginTop: 4, paddingHorizontal: 10 },
});
