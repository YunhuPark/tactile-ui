import { fireEvent, render, screen } from "@testing-library/react-native";
import { useState } from "react";
import { FloatingHearts } from "../tactile/FloatingHearts";
import { flush, light } from "./util";

function Host() {
  const [n, setN] = useState(10);
  return <FloatingHearts count={n} label="응원하기" maxHearts={5} onTap={() => setN((x) => x + 1)} />;
}

/** 떠 있는 하트 수(버튼 안의 하트 하나는 뺀다) */
const floating = () => screen.getAllByText("♥", { includeHiddenElements: true }).length - 1;

describe("FloatingHearts", () => {
  it("누를 때마다 하트가 하나 떠오르고 Light, 다 오르면 사라진다", async () => {
    // RN 테스트 환경은 애니메이션을 바로 끝내므로, 누른 직후에 하트가 생기는지와 끝나면 치워지는지만 본다.
    render(<Host />);
    await flush(50);
    for (let i = 0; i < 8; i++) {
      fireEvent.press(screen.getByRole("button"));
      expect(floating()).toBeGreaterThanOrEqual(1);
      await flush(50);
    }
    expect(screen.getByRole("button", { name: "응원하기, 18번" })).toBeTruthy();
    expect(light()).toBe(8);
    await flush(1600);
    expect(floating()).toBe(0);
  });
});
