// Expo 의 babel-preset-expo 와 같게: Reanimated 4 의 worklet 변환 플러그인을 마지막에 둔다.
module.exports = {
  presets: ["module:@react-native/babel-preset"],
  plugins: ["react-native-worklets/plugin"],
};
