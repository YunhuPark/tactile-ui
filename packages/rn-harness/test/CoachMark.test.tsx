import { fireEvent, render, screen } from "@testing-library/react-native";
import { useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { CoachMarkHost } from "../tactile/CoachMark";
import { stubWindowRect } from "./gesture";
import { flush, H, light } from "./util";

const onDone = jest.fn();
function App({ lost = false }: { lost?: boolean }) {
  const [show, setShow] = useState(true);
  const a = useRef<View>(null);
  const missing = useRef<View>(null);
  const b = useRef<View>(null);
  return (
    <CoachMarkHost
      visible={show}
      onDone={() => {
        onDone();
        setShow(false);
      }}
      steps={[
        { target: a, title: "위쪽", text: "여기서 찾아요" },
        ...(lost ? [{ target: missing, title: "없는 곳", text: "" }] : []),
        { target: b, title: "아래쪽", text: "여기서 적어요" },
      ]}
    >
      <View ref={a} testID="a" />
      <View ref={b} testID="b" />
      <Text>본문</Text>
    </CoachMarkHost>
  );
}

const get = (id: string) => screen.getByTestId(id, { includeHiddenElements: true });
async function setup(lost = false) {
  onDone.mockClear();
  render(<App lost={lost} />);
  // 조상 View 까지 모두 값을 바꾸므로 바깥(host)은 마지막에 둔다.
  stubWindowRect(get("a"), 100, 80, 80, 40);
  stubWindowRect(get("b"), 300, 700, 56, 56);
  const host = get("a").parent!.parent!.parent!;
  stubWindowRect(host, 0, 0, 375, 812);
  await flush(700);
}
const press = (name: string) => fireEvent.press(screen.getByRole("button", { name }));
const bubble = () => {
  let n = screen.getByText(/^(위쪽|아래쪽)$/).parent;
  while (n && StyleSheet.flatten(n.props.style)?.width !== 272) n = n.parent;
  return StyleSheet.flatten(n!.props.style);
};

describe("CoachMark", () => {
  it("한 곳씩 비추고, 말풍선은 위쪽이면 아래에 아래쪽이면 위에 놓인다", async () => {
    await setup();
    expect(screen.getByText("위쪽")).toBeTruthy();
    expect(bubble()).toMatchObject({ top: 80 + 40 + 6 + 14, left: 16 });
    press("다음");
    await flush(700);
    expect(screen.getByText("아래쪽")).toBeTruthy();
    expect(bubble()).toMatchObject({ bottom: 812 - (700 - 6) + 14, left: 375 - 272 - 16 });
    expect(screen.queryByRole("button", { name: "건너뛰기" })).toBeNull();
    expect(H.selectionAsync).toHaveBeenCalledTimes(1);
    press("알겠어요");
    await flush(400);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(light()).toBe(1);
    expect(screen.queryByText("아래쪽")).toBeNull();
    expect(screen.getByText("본문")).toBeTruthy();
  });

  it("떠 있는 동안 뒤쪽은 스크린리더가 읽지 않는다", async () => {
    await setup();
    expect(screen.queryByText("본문")).toBeNull();
  });

  it("건너뛰기를 누르면 바로 끝난다", async () => {
    await setup();
    press("건너뛰기");
    await flush(400);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("위쪽")).toBeNull();
  });

  it("화면에 없는 곳은 건너뛴다", async () => {
    await setup(true);
    press("다음");
    await flush(700);
    expect(screen.getByText("아래쪽")).toBeTruthy();
  });
});
