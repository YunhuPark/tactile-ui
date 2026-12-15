// Expo Snack 데모 · local-market — 웹 쇼케이스의 'Expo Go로 열기'가 이 파일을 App.tsx 로 쓴다.
import { Platform, StatusBar } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { LocalMarketApp } from "./tactile/LocalMarketKit";

const TOP = Platform.OS === "ios" ? 54 : (StatusBar.currentHeight ?? 24);

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <LocalMarketApp topInset={TOP} />
    </GestureHandlerRootView>
  );
}
