// expo-haptics 는 네이티브 모듈이라 테스트에서는 호출만 기록한다.
jest.mock("expo-haptics", () => ({
  selectionAsync: jest.fn(() => Promise.resolve()),
  impactAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: "light", Medium: "medium", Heavy: "heavy", Soft: "soft", Rigid: "rigid" },
  NotificationFeedbackType: { Success: "success", Warning: "warning", Error: "error" },
}));

// Reanimated 4 의 공식 jest 설정 (공유 값·애니메이션 스타일을 JS 에서 바로 계산).
require("react-native-reanimated").setUpTests();
