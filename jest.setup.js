// В тестах нет настоящего телефона: подменяем хранилище на версию в памяти
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
