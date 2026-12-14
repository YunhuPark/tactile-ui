/** RN 기본 jest 프리셋 + expo-haptics 목 + Reanimated · Gesture Handler 테스트 설정. 템플릿은 tactile/ 에 CLI 로 설치된다(prepare.mjs). */
module.exports = {
  preset: "react-native",
  setupFiles: ["react-native-gesture-handler/jestSetup.js", "<rootDir>/test/setup.ts"],
  testMatch: ["<rootDir>/test/**/*.test.tsx"],
  // 첫 실행(바벨 캐시 없음)에 변환이 느려 기본 5초를 넘기는 일이 있다.
  testTimeout: 30000,
  transformIgnorePatterns: ["node_modules/(?!((jest-)?react-native|@react-native(-community)?|react-native-reanimated|react-native-worklets|react-native-gesture-handler)/)"],
};
