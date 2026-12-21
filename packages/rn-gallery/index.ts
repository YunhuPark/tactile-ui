import { registerRootComponent } from "expo";
import App from "./App";

// 브라우저가 옆으로 미는 손짓을 "뒤로 가기"로, 아래로 당기는 손짓을 "새로고침"으로 가로채지 않게 한다
if (typeof document !== "undefined") {
  document.documentElement.style.overscrollBehavior = "none";
  document.body.style.overscrollBehavior = "none";
}

registerRootComponent(App);
