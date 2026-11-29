import { Image, Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Button from '../components/Button';
import Header from '../components/Header';
import { Failed, Loading } from '../components/LoadState';
import { useApi } from '../api/http';
import { fetchSummary } from '../api/wiki';
import { colors } from '../theme';
import type { ScreenProps } from '../types';

export default function ArticleView({ back, params }: ScreenProps) {
  const { bottom } = useSafeAreaInsets();
  const title = params?.title ?? '';
  const { data, loading, error, reload } = useApi(() => fetchSummary(title), [title]);

  return (
    <View style={s.root}>
      <Header title="Статья" onBack={back} />

      {loading && !data ? (
        <Loading />
      ) : error && !data ? (
        <Failed message={error} onRetry={reload} />
      ) : data ? (
        <>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.body}>
            {data.image ? <Image source={{ uri: data.image }} style={s.image} resizeMode="cover" /> : null}
            <Text style={s.title}>{data.title}</Text>
            {data.description ? <Text style={s.desc}>{data.description}</Text> : null}
            <Text style={s.text}>{data.extract}</Text>
          </ScrollView>
          <View style={[s.footer, { paddingBottom: bottom + 12 }]}>
            <Button title="Читать полностью" onPress={() => Linking.openURL(data.url)} />
          </View>
        </>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fff' },
  body: { paddingHorizontal: 20, paddingBottom: 24 },
  image: { width: '100%', height: 210, borderRadius: 12, backgroundColor: colors.tint, marginBottom: 16 },
  title: { fontSize: 22, lineHeight: 28, fontWeight: '700', letterSpacing: -0.4, color: colors.text },
  desc: { fontSize: 12, color: colors.muted, marginTop: 4 },
  text: { fontSize: 14, lineHeight: 22, color: colors.text, marginTop: 16 },
  footer: { paddingHorizontal: 20, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.line },
});
