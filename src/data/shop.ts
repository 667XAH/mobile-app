export type Product = {
  id: string;
  name: string;
  price: number;
  kind: 'tshirt' | 'pants' | 'dress' | 'jacket' | 'shoes' | 'boots';
  desc: string;
  sizes: string[];
  // Цвета в тех же словах, что и в фильтре, и средняя оценка покупателей
  colors: string[];
  rating: number;
};

export const clothSizes = ['XS', 'S', 'M', 'L', 'XL'];
export const shoeSizes = ['38', '39', '40', '41', '42', '43'];

export const palette: { name: string; hex: string }[] = [
  { name: 'Чёрный', hex: '#1F2430' },
  { name: 'Серый', hex: '#6B7280' },
  { name: 'Светло-серый', hex: '#C9CED8' },
  { name: 'Белый', hex: '#F4F6FA' },
];

export const catalog: Product[] = [
  {
    id: 'tshirt',
    colors: ['ЧЁРНЫЙ', 'БЕЛЫЙ', 'СЕРЫЙ'],
    rating: 4.6,
    name: 'Потрясающая футболка',
    price: 12,
    kind: 'tshirt',
    sizes: clothSizes,
    desc: 'Идеальная футболка, если хочется выглядеть стильно и при этом чувствовать себя комфортно. Подойдёт для любого случая. Сшита из 100% хлопка, есть в четырёх цветах. Современный крой делает образ легче. Отлично подходит для тёплых дней.',
  },
  {
    id: 'pants',
    colors: ['СИНИЙ', 'ЧЁРНЫЙ'],
    rating: 4.2,
    name: 'Сказочные брюки',
    price: 15,
    kind: 'pants',
    sizes: ['38', '40', '42', '44', '46'],
    desc: 'Свободные брюки прямого кроя из плотного хлопка. Высокая посадка, два боковых кармана. Хорошо сидят и не мнутся в дороге.',
  },
  {
    id: 'dress',
    colors: ['КРАСНЫЙ', 'РОЗОВЫЙ'],
    rating: 4.8,
    name: 'Эффектное платье',
    price: 20,
    kind: 'dress',
    sizes: clothSizes,
    desc: 'Лёгкое платье длиной до колена из вискозы. Мягко ложится по фигуре и не сковывает движений. Подходит и для прогулки, и для вечера.',
  },
  {
    id: 'jacket',
    colors: ['СИНИЙ', 'ЗЕЛЁНЫЙ'],
    rating: 3.9,
    name: 'Удивительная куртка',
    price: 18,
    kind: 'jacket',
    sizes: clothSizes,
    desc: 'Лёгкая куртка на межсезонье. Ветрозащитная ткань, капюшон убирается в воротник. Два кармана на молнии.',
  },
  {
    id: 'boots',
    colors: ['ЗЕЛЁНЫЙ', 'ЧЁРНЫЙ'],
    rating: 4.5,
    name: 'Замечательные ботинки',
    price: 18,
    kind: 'boots',
    sizes: shoeSizes,
    desc: 'Кожаные ботинки на устойчивой подошве. Внутри мягкая подкладка, снаружи пропитка от влаги. Подходят для города и коротких прогулок за городом.',
  },
  {
    id: 's1',
    colors: ['ЗЕЛЁНЫЙ', 'БЕЛЫЙ'],
    rating: 4.3,
    name: 'Потрясающие кроссовки',
    price: 12,
    kind: 'shoes',
    sizes: shoeSizes,
    desc: 'Лёгкие кроссовки на каждый день. Сетчатый верх дышит, подошва не скользит по мокрому асфальту.',
  },
  {
    id: 's2',
    colors: ['ЧЁРНЫЙ', 'КРАСНЫЙ'],
    rating: 4.7,
    name: 'Невероятные кроссовки',
    price: 15,
    kind: 'shoes',
    sizes: shoeSizes,
    desc: 'Кроссовки с амортизирующей подошвой. Хорошо держат стопу, подходят для долгих прогулок и пробежек.',
  },
  {
    id: 's3',
    colors: ['БЕЛЫЙ', 'СЕРЫЙ'],
    rating: 3.6,
    name: 'Фантастические кроссовки',
    price: 15,
    kind: 'shoes',
    sizes: shoeSizes,
    desc: 'Классический силуэт и плотная шнуровка. Верх из износостойкого текстиля, стелька съёмная.',
  },
  {
    id: 's4',
    colors: ['ЗЕЛЁНЫЙ', 'ЖЁЛТЫЙ'],
    rating: 4.1,
    name: 'Великолепные кроссовки',
    price: 12,
    kind: 'shoes',
    sizes: shoeSizes,
    desc: 'Лёгкая пара для повседневной носки. Мягкий задник не натирает, вес около 280 граммов.',
  },
  {
    id: 's5',
    colors: ['ОРАНЖЕВЫЙ', 'РОЗОВЫЙ', 'ФИОЛЕТОВЫЙ'],
    rating: 3.4,
    name: 'Сногсшибательные кроссовки',
    price: 12,
    kind: 'shoes',
    sizes: shoeSizes,
    desc: 'Яркие кроссовки на толстой подошве. Хорошо сочетаются с джинсами и спортивными брюками.',
  },
  {
    id: 's6',
    colors: ['СИНИЙ', 'ЗЕЛЁНЫЙ', 'СЕРЫЙ'],
    rating: 4.4,
    name: 'Чудесные кроссовки',
    price: 15,
    kind: 'shoes',
    sizes: shoeSizes,
    desc: 'Универсальная модель на все сезоны. Верх из прочной ткани, подошва с глубоким протектором.',
  },
];

export const productById = (id: string) => catalog.find((p) => p.id === id);

export const forYou = ['tshirt', 'pants', 'dress', 'jacket'];
export const summer = ['s1', 'dress', 's4', 'tshirt', 's5', 'pants'];

export const money = (n: number) => `€ ${n.toFixed(2).replace('.', ',')}`;
