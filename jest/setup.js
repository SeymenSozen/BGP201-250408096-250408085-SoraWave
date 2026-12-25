/* eslint-env jest */
jest.mock('@react-native-firebase/firestore', () => ({
  __esModule: true,
  default: require('./firebaseFake').firestore,
}));
jest.mock('@react-native-firebase/auth', () => ({
  __esModule: true,
  default: require('./firebaseFake').auth,
}));
jest.mock('react-native-image-picker', () => ({
  launchImageLibrary: jest.fn(async () => ({ didCancel: true })),
}));
jest.mock('react-native-safe-area-context', () =>
  require('react-native-safe-area-context/jest/mock').default,
);
