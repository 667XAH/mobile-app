import { useState } from 'react';
import {
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export const soft = {
  blue: '#2459F0',
  field: '#E9EEFF',
  band: '#D9E3FF',
  hint: '#8EA5EE',
  text: '#11141C',
  page: '#F1F4FF',
};

type Props = Omit<TextInputProps, 'style'> & {
  label?: string;
  secure?: boolean;
  // Текст ошибки под полем. Пока он есть, рамка поля красная.
  error?: string;
  style?: StyleProp<ViewStyle>;
};

export default function SoftField({ label, secure, error, style, ...rest }: Props) {
  const [hidden, setHidden] = useState(!!secure);

  return (
    <View style={style}>
      {label ? <Text style={s.label}>{label}</Text> : null}
      <View style={[s.box, !!error && s.boxError]}>
        <TextInput
          {...rest}
          accessibilityLabel={rest.accessibilityLabel ?? label ?? rest.placeholder}
          accessibilityHint={error}
          secureTextEntry={hidden}
          placeholderTextColor={soft.hint}
          style={s.input}
        />
        {secure ? (
          <Pressable
            onPress={() => setHidden((h) => !h)}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Показать пароль' : 'Скрыть пароль'}
          >
            <Ionicons
              name={hidden ? 'eye-off-outline' : 'eye-outline'}
              size={18}
              color={soft.blue}
            />
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <Text style={s.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  label: { fontSize: 14, fontWeight: '700', color: soft.text, marginBottom: 8 },
  box: {
    height: 46,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: soft.field,
    borderRadius: 12,
    paddingHorizontal: 16,
  },
  boxError: { borderWidth: 1, borderColor: '#E5484D' },
  error: { fontSize: 11, lineHeight: 15, color: '#E5484D', marginTop: 4, marginLeft: 4 },
  input: { flex: 1, fontSize: 13, color: soft.text, padding: 0 },
});
