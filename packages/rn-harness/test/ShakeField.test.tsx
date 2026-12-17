import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { createRef } from "react";
import { ShakeField, type ShakeFieldHandle } from "../tactile/ShakeField";
import { flush, medium } from "./util";

const ref = createRef<ShakeFieldHandle>();
const validate = () => {
  let ok = false;
  act(() => {
    ok = ref.current!.validate();
  });
  return ok;
};
const setup = () => render(<ShakeField ref={ref} label="이름" validator={(v) => (v.trim() ? null : "이름을 적어 주세요")} />);

describe("ShakeField", () => {
  it("비어 있으면 false, 이유를 적고 medium 한 번", async () => {
    setup();
    expect(screen.queryByText("이름을 적어 주세요")).toBeNull();
    expect(validate()).toBe(false);
    expect(screen.getByText("이름을 적어 주세요")).toBeTruthy();
    expect(medium()).toBe(1);
    await flush(800);
    expect(screen.getByLabelText("이름, 이름을 적어 주세요")).toBeTruthy(); // 스크린리더도 이유를 읽는다
  });

  it("고치기 시작하면 오류가 사라지고, 맞으면 true", () => {
    setup();
    validate();
    fireEvent.changeText(screen.getByLabelText(/이름/), "바다");
    expect(screen.queryByText("이름을 적어 주세요")).toBeNull();
    expect(validate()).toBe(true);
    expect(ref.current!.value()).toBe("바다");
    expect(medium()).toBe(1);
  });
});
