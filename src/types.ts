import type { ComponentProps } from 'react';
import type { Ionicons } from '@expo/vector-icons';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export type Route =
  | 'welcome'
  | 'interests'
  | 'plans'
  | 'login'
  | 'signup'
  | 'code'
  | 'chats'
  | 'chat'
  | 'settings'
  | 'account'
  | 'password'
  | 'home'
  | 'gallery'
  | 'empty'
  | 'feedback'
  | 'search'
  | 'results'
  | 'filter'
  | 'shop'
  | 'product'
  | 'bag'
  | 'checkout'
  | 'events'
  | 'map'
  | 'friends'
  | 'weather'
  | 'rates'
  | 'crypto'
  | 'articles'
  | 'article'
  | 'orders';

export type Params = {
  chatId?: string;
  chatName?: string;
  productId?: string;
  title?: string;
  // Экран ввода кода: на какую почту отправлен код и зачем (регистрация или сброс пароля)
  email?: string;
  purpose?: 'signup' | 'reset';
};

export type ScreenProps = {
  go: (route: Route, params?: Params) => void;
  back: () => void;
  reset: (route: Route) => void;
  params?: Params;
};
