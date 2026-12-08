/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  setupFiles: ['<rootDir>/jest.setup.js'],
  setupFilesAfterEnv: ['<rootDir>/jest.setup.after.js'],
  testPathIgnorePatterns: ['/node_modules/', '/ios/', '/android/'],
  // pnpm keeps packages under node_modules/.pnpm; React Native ones ship
  // untranspiled code and must go through Babel.
  transformIgnorePatterns: [
    'node_modules/(?!(\\.pnpm/[^/]+/node_modules/)?((jest-)?react-native|@react-native(-community)?|@react-native-google-signin|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|expo-.*|react-navigation|@react-navigation/.*|nativewind|react-native-css-interop|phosphor-react-native|@loopi/.*|openapi-fetch|standard-navigation|@noble/.*))',
  ],
};
