import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const tones = ['#E6EDFC', '#FDE8E1', '#E3F5EC', '#F3E8FD', '#FFF3D6', '#E1F3FA'];
const inks = ['#5B7FD6', '#D9734F', '#3E9A6A', '#8B5CC9', '#B8892A', '#3A8DB0'];

// С именем — цветной кружок с инициалами (цвет зависит от имени), без имени — силуэт из макета
export default function Avatar({ size = 44, name }: { size?: number; name?: string }) {
  const initials = name
    ? name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase())
        .join('')
    : '';
  const tone = name ? [...name].reduce((n, ch) => n + ch.charCodeAt(0), 0) % tones.length : 0;

  return (
    <View
      accessible={false}
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.32,
        backgroundColor: tones[tone],
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {initials ? (
        <Text style={{ fontSize: size * 0.36, fontWeight: '700', color: inks[tone] }}>{initials}</Text>
      ) : (
        <Ionicons name="person" size={size * 0.58} color="#A9C3F7" />
      )}
    </View>
  );
}
