import { useRef, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, Region } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Button from '../components/Button';
import { plural } from '../api/http';
import { money } from '../data/shop';
import { colors } from '../theme';
import type { ScreenProps } from '../types';

type Place = {
  id: string;
  title: string;
  price: number;
  lat: number;
  lon: number;
  desc: string;
  host: string;
  rating: string;
};

const places: Place[] = [
  { id: 'p1', title: 'Отличная квартира', price: 150, lat: 43.2389, lon: 76.9455, host: 'Карен Роу', rating: '4,8',
    desc: 'Квартира на четверых. Тихий двор, хорошее расположение, рядом остановки и много ресторанов.' },
  { id: 'p2', title: 'Студия у парка', price: 95, lat: 43.2564, lon: 76.9286, host: 'Айдар Нурлан', rating: '4,6',
    desc: 'Светлая студия с большим окном. До парка пять минут пешком, есть кухня и рабочее место.' },
  { id: 'p3', title: 'Квартира с видом на горы', price: 180, lat: 43.2218, lon: 76.9097, host: 'Мария Орлова', rating: '4,9',
    desc: 'Две комнаты, с балкона видно Заилийский Алатау. Подойдёт для семьи или небольшой компании.' },
  { id: 'p4', title: 'Лофт в центре', price: 210, lat: 43.2503, lon: 76.9451, host: 'Данияр Серик', rating: '4,7',
    desc: 'Высокие потолки, кирпичные стены, всё необходимое для работы и отдыха. Рядом метро.' },
  { id: 'p5', title: 'Уютная однушка', price: 70, lat: 43.2701, lon: 76.8893, host: 'Елена Ким', rating: '4,4',
    desc: 'Недорогая квартира для одного или двоих. Свежий ремонт, рядом магазины и аптека.' },
  { id: 'p6', title: 'Апартаменты на Достык', price: 160, lat: 43.2322, lon: 76.9566, host: 'Тимур Абдрахманов', rating: '4,8',
    desc: 'Просторные апартаменты в новом доме. Подземная парковка, консьерж, быстрый интернет.' },
  { id: 'p7', title: 'Дом в предгорье', price: 240, lat: 43.1975, lon: 76.9732, host: 'Ольга Белова', rating: '5,0',
    desc: 'Небольшой дом с участком и мангальной зоной. До центра около двадцати минут на машине.' },
  { id: 'p8', title: 'Комната рядом с метро', price: 45, lat: 43.2447, lon: 76.8721, host: 'Руслан Ахмет', rating: '4,2',
    desc: 'Отдельная комната в квартире. Общая кухня и ванная, тихие соседи.' },
  { id: 'p9', title: 'Двушка на Аль-Фараби', price: 135, lat: 43.2177, lon: 76.9288, host: 'Светлана Попова', rating: '4,6',
    desc: 'Две изолированные комнаты, большая кухня. Рядом торговый центр и остановка.' },
];

const start: Region = { latitude: 43.2389, longitude: 76.9286, latitudeDelta: 0.12, longitudeDelta: 0.12 };

export default function MapScreen({ back }: ScreenProps) {
  const { top, bottom } = useSafeAreaInsets();
  const map = useRef<MapView>(null);
  const [selected, setSelected] = useState<Place | null>(null);
  const [details, setDetails] = useState(false);
  const [page, setPage] = useState(0);

  const pick = (p: Place | null) => {
    setSelected(p);
    setPage(0);
    if (p) map.current?.animateToRegion({ latitude: p.lat - 0.012, longitude: p.lon, latitudeDelta: 0.06, longitudeDelta: 0.06 }, 300);
  };

  const word = plural(places.length, 'вариант', 'варианта', 'вариантов');

  return (
    <View style={s.root}>
      <MapView
        ref={map}
        style={StyleSheet.absoluteFill}
        initialRegion={start}
        onPress={() => pick(null)}
        toolbarEnabled={false}
        showsPointsOfInterests={false}
      >
        {places.map((p) => (
          <Marker
            key={p.id}
            coordinate={{ latitude: p.lat, longitude: p.lon }}
            onPress={(e) => {
              e.stopPropagation();
              pick(p);
            }}
            tracksViewChanges={false}
            anchor={{ x: 0.5, y: 0.5 }}
          >
            <View style={s.pinWrap}>
              <View style={[s.pin, selected?.id === p.id && s.pinOn]}>
                <View style={s.pinDot} />
              </View>
            </View>
          </Marker>
        ))}
      </MapView>

      <View style={[s.top, { paddingTop: top + 10 }]}>
        <Pressable onPress={back} hitSlop={10} style={s.backBtn}>
          <Ionicons name="chevron-back" size={22} color={colors.primary} />
        </Pressable>
        <View style={s.titleBox}>
          <Text style={s.city}>Алматы</Text>
          <Text style={s.count}>{places.length} {word}</Text>
        </View>
        <View style={s.backBtn} />
      </View>

      {selected ? (
        <View style={[s.sheet, { paddingBottom: bottom + 16 }]}>
          <View style={s.handle} />
          <View style={s.photo}>
            <Ionicons name="image-outline" size={30} color={colors.tintDeep} />
            <View style={s.photoDots}>
              {[0, 1, 2, 3, 4].map((i) => (
                <Pressable key={i} onPress={() => setPage(i)} hitSlop={4}>
                  <View style={[s.dot, i === page && s.dotOn]} />
                </Pressable>
              ))}
            </View>
          </View>
          <Text style={s.name}>{selected.title}</Text>
          <Text style={s.price}>{money(selected.price)} за ночь</Text>
          <Text style={s.label}>О ЖИЛЬЕ</Text>
          <Text style={s.desc} numberOfLines={2}>{selected.desc}</Text>
          <Text style={s.label}>ХОЗЯИН</Text>
          <View style={s.host}>
            <View style={s.hostAva}>
              <Ionicons name="person" size={12} color="#A9C3F7" />
            </View>
            <Text style={s.hostName}>{selected.host}</Text>
            <Ionicons name="star" size={11} color={colors.primary} />
            <Text style={s.hostRating}>{selected.rating}</Text>
          </View>
          <Button title="Подробнее" variant="outline" onPress={() => setDetails(true)} style={{ marginTop: 14 }} />
        </View>
      ) : null}

      <Modal visible={details && !!selected} animationType="slide" onRequestClose={() => setDetails(false)}>
        {selected ? (
          <View style={[s.modal, { paddingTop: top + 12, paddingBottom: bottom + 16 }]}>
            <Pressable onPress={() => setDetails(false)} hitSlop={10} style={s.close}>
              <Ionicons name="close" size={22} color={colors.text} />
            </Pressable>
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={[s.photo, { height: 200 }]}>
                <Ionicons name="image-outline" size={36} color={colors.tintDeep} />
              </View>
              <Text style={[s.name, { fontSize: 20 }]}>{selected.title}</Text>
              <Text style={s.price}>{money(selected.price)} за ночь · рейтинг {selected.rating}</Text>
              <Text style={s.label}>О ЖИЛЬЕ</Text>
              <Text style={s.desc}>{selected.desc}</Text>
              <Text style={s.label}>ХОЗЯИН</Text>
              <Text style={s.desc}>{selected.host}</Text>
            </ScrollView>
            <Button
              title="Забронировать"
              onPress={() => {
                setDetails(false);
                Alert.alert('Заявка отправлена', `${selected.host} ответит вам в течение дня.`);
              }}
            />
          </View>
        ) : null}
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#E8ECF3' },
  top: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16 },
  backBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  titleBox: { flex: 1, alignItems: 'center' },
  city: { fontSize: 15, fontWeight: '700', color: colors.text },
  count: { fontSize: 10, color: colors.muted, marginTop: 1 },
  pinWrap: { padding: 2 },
  pin: { width: 26, height: 26, borderRadius: 13, borderWidth: 3, borderColor: '#fff', backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  pinOn: { backgroundColor: '#0F3FA8' },
  pinDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#fff' },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingHorizontal: 20, paddingTop: 8 },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colors.line, marginBottom: 12 },
  photo: { height: 120, borderRadius: 10, backgroundColor: colors.tint, alignItems: 'center', justifyContent: 'center' },
  photoDots: { position: 'absolute', bottom: 8, flexDirection: 'row', gap: 5 },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.tintDeep },
  dotOn: { backgroundColor: colors.primary },
  name: { fontSize: 15, fontWeight: '700', color: colors.text, marginTop: 14 },
  price: { fontSize: 12, color: colors.muted, marginTop: 3 },
  label: { fontSize: 9, fontWeight: '700', color: colors.muted, letterSpacing: 0.6, marginTop: 14, marginBottom: 5 },
  desc: { fontSize: 12, lineHeight: 17, color: colors.text },
  host: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  hostAva: { width: 20, height: 20, borderRadius: 7, backgroundColor: '#E6EDFC', alignItems: 'center', justifyContent: 'center' },
  hostName: { fontSize: 12, color: colors.text, marginRight: 4 },
  hostRating: { fontSize: 11, color: colors.text },
  modal: { flex: 1, backgroundColor: '#fff', paddingHorizontal: 20 },
  close: { alignSelf: 'flex-start', marginBottom: 12 },
});
