// Expo Snack 데모 · health-habit — 웹 쇼케이스의 'Expo Go로 열기'가 이 파일을 App.tsx 로 쓴다.
import { Platform, StatusBar } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { HealthHabitApp } from "./tactile/HealthHabitKit";

const TOP = Platform.OS === "ios" ? 54 : (StatusBar.currentHeight ?? 24);

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <HealthHabitApp topInset={TOP} />
    </GestureHandlerRootView>
  );
}
