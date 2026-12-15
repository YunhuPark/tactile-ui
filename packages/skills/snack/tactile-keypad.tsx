// Expo Snack 데모 · tactile-keypad — 웹 쇼케이스의 'Expo Go로 열기'가 이 파일을 App.tsx 로 쓴다.
import { useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { PinInput, type PinInputHandle } from "./tactile/TactileKeypad";

export default function App() {
  const pin = useRef<PinInputHandle>(null);
  const [msg, setMsg] = useState("비밀번호는 123456 이에요");
  return (
    <View style={s.page}>
      <PinInput
        ref={pin}
        length={6}
        title="간편 비밀번호"
        onComplete={async (code) => {
          if (code === "123456") setMsg("맞았어요!");
          else {
            setMsg("틀렸어요. 다시 입력해 주세요");
            await pin.current?.shake();
          }
        }}
      />
      <Text style={s.msg}>{msg}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  msg: { color: "#8B95A1", fontSize: 14, marginBottom: 32, textAlign: "center" },
  page: { backgroundColor: "#fff", flex: 1, justifyContent: "flex-end", paddingTop: 80 },
});
