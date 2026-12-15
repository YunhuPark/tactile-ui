// Expo Snack 데모 · secure-onboarding — 웹 쇼케이스의 'Expo Go로 열기'가 이 파일을 App.tsx 로 쓴다.
import { Platform, StatusBar } from "react-native";
import { SecureOnboardingApp } from "./tactile/SecureOnboardingKit";

const TOP = Platform.OS === "ios" ? 54 : (StatusBar.currentHeight ?? 24);

export default function App() {
  return <SecureOnboardingApp topInset={TOP} />;
}
