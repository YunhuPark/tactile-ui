/** RN 기본 jest 프리셋 + expo-haptics 목. 템플릿은 tactile/ 에 CLI 로 설치된다(prepare.mjs). */
module.exports = {
  preset: "react-native",
  setupFiles: ["<rootDir>/test/setup.ts"],
  testMatch: ["<rootDir>/test/**/*.test.tsx"],
};
