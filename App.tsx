import { ComponentType, useEffect, useState } from 'react';
import { ActivityIndicator, BackHandler, StatusBar, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Welcome from './src/screens/Welcome';
import Interests from './src/screens/Interests';
import Plans from './src/screens/Plans';
import Login from './src/screens/Login';
import SignUp from './src/screens/SignUp';
import Code from './src/screens/Code';
import Chats from './src/screens/Chats';
import Chat from './src/screens/Chat';
import Settings from './src/screens/Settings';
import NewAccount from './src/screens/NewAccount';
import SetPassword from './src/screens/SetPassword';
import Home from './src/screens/Home';
import Gallery from './src/screens/Gallery';
import EmptyState from './src/screens/EmptyState';
import Feedback from './src/screens/Feedback';
import Search from './src/screens/Search';
import Results from './src/screens/Results';
import Filter from './src/screens/Filter';
import Shop from './src/screens/Shop';
import Product from './src/screens/Product';
import Bag from './src/screens/Bag';
import Checkout from './src/screens/Checkout';
import Events from './src/screens/Events';
import MapScreen from './src/screens/MapScreen';
import Friends from './src/screens/Friends';
import Weather from './src/screens/Weather';
import Rates from './src/screens/Rates';
import Crypto from './src/screens/Crypto';
import Articles from './src/screens/Articles';
import ArticleView from './src/screens/ArticleView';
import Orders from './src/screens/Orders';
import { initAuth, sessionStore } from './src/services/auth';
import { whenHydrated } from './src/store/createStore';
import { colors } from './src/theme';
import type { Params, Route, ScreenProps } from './src/types';

const screens: Record<Route, ComponentType<ScreenProps>> = {
  welcome: Welcome,
  interests: Interests,
  plans: Plans,
  login: Login,
  signup: SignUp,
  code: Code,
  chats: Chats,
  chat: Chat,
  settings: Settings,
  account: NewAccount,
  password: SetPassword,
  home: Home,
  gallery: Gallery,
  empty: EmptyState,
  feedback: Feedback,
  search: Search,
  results: Results,
  filter: Filter,
  shop: Shop,
  product: Product,
  bag: Bag,
  checkout: Checkout,
  events: Events,
  map: MapScreen,
  friends: Friends,
  weather: Weather,
  rates: Rates,
  crypto: Crypto,
  articles: Articles,
  article: ArticleView,
  orders: Orders,
};

type Entry = { route: Route; params?: Params };

export default function App() {
  const [stack, setStack] = useState<Entry[]>([{ route: 'welcome' }]);
  const [ready, setReady] = useState(false);

  // Сначала читаем сохранённые данные и сессию: вошедший пользователь сразу попадает в чаты
  useEffect(() => {
    let alive = true;
    let settled = false;
    const done = () => {
      // Срабатывает один раз: иначе поздний ответ сбросил бы экран, на который пользователь уже перешёл
      if (!alive || settled) return;
      settled = true;
      setStack([{ route: sessionStore.get() ? 'chats' : 'welcome' }]);
      setReady(true);
    };
    // Даже если хранилище или сеть зависли, через 3 секунды показываем приложение
    const fallback = setTimeout(done, 3000);
    Promise.all([whenHydrated(), initAuth().catch(() => {})]).finally(() => {
      clearTimeout(fallback);
      done();
    });
    return () => {
      alive = false;
      clearTimeout(fallback);
    };
  }, []);

  const go = (route: Route, params?: Params) => setStack((s) => [...s, { route, params }]);
  const back = () =>
    setStack((s) =>
      s.length > 1 ? s.slice(0, -1) : ['welcome', 'chats'].includes(s[0].route) ? s : [{ route: 'chats' }],
    );
  const reset = (route: Route) => setStack([{ route }]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (stack.length > 1) {
        back();
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [stack]);

  if (!ready) {
    return (
      <View style={{ flex: 1, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  const { route, params } = stack[stack.length - 1];
  const Current = screens[route];

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      <View style={{ flex: 1, backgroundColor: '#fff' }}>
        <Current go={go} back={back} reset={reset} params={params} />
      </View>
    </SafeAreaProvider>
  );
}
