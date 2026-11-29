import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme';
import type { IconName, Route } from '../types';

type Tab = 'shop' | 'categories' | 'stores' | 'profile';

const tabs: { key: Tab; label: string; icon: IconName; route: Route }[] = [
  { key: 'shop', label: 'Обзор', icon: 'compass', route: 'shop' },
  { key: 'categories', label: 'Категории', icon: 'grid', route: 'search' },
  { key: 'stores', label: 'Магазины', icon: 'storefront', route: 'map' },
  { key: 'profile', label: 'Профиль', icon: 'person', route: 'settings' },
];

export default function ShopTabs({ active, reset }: { active: Tab; reset: (r: Route) => void }) {
  const { bottom } = useSafeAreaInsets();
  return (
    <View style={[s.bar, { paddingBottom: bottom + 6 }]}>
      {tabs.map((t) => {
        const on = t.key === active;
        return (
          <Pressable key={t.key} style={s.tab} onPress={() => !on && reset(t.route)}>
            <Ionicons name={t.icon} size={20} color={on ? colors.primary : '#C3C8D3'} />
            <Text style={[s.label, on && s.labelOn]}>{t.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  bar: { flexDirection: 'row', paddingTop: 10, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: colors.line },
  tab: { flex: 1, alignItems: 'center', gap: 3 },
  label: { fontSize: 10, color: colors.muted },
  labelOn: { color: colors.primary, fontWeight: '600' },
});
