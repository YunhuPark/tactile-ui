import { fireEvent, render, screen } from "@testing-library/react-native";
import { useState } from "react";
import { Text, View } from "react-native";
import { ReorderList, moveItem } from "../tactile/ReorderList";
import { drag, dragPath, layout } from "./gesture";
import { flush, H, light, medium } from "./util";

const onDragChange = jest.fn();

function App() {
  const [rows, setRows] = useState(["하나", "둘", "셋"]);
  return (
    <ReorderList
      data={rows}
      keyOf={(r) => r}
      labelOf={(r) => r}
      onDragChange={onDragChange}
      onReorder={(from, to) => setRows((rs) => moveItem(rs, from, to))}
      renderItem={(r, _i, handle) => (
        <View>
          <Text testID="row">{r}</Text>
          {handle}
        </View>
      )}
    />
  );
}

const order = () => screen.getAllByTestId("row").map((t) => t.props.children);
const handle = (name: string) => screen.getByLabelText(`${name} 순서 바꾸기`);

function setup() {
  onDragChange.mockClear();
  render(<App />);
  // 높이 60, 간격 8
  for (const name of ["하나", "둘", "셋"]) layout(screen.getByText(name), 343, 60);
}

describe("ReorderList", () => {
  it("한 칸 아래로 끌면 자리가 바뀐다: 집을 때 medium, 넘을 때 selection, 놓을 때 light", async () => {
    setup();
    drag(handle("하나"), 0, 60);
    expect(order()).toEqual(["하나", "둘", "셋"]); // 안착한 뒤에 순서를 바꾼다
    await flush(1500);
    expect(order()).toEqual(["둘", "하나", "셋"]);
    expect(medium()).toBe(1);
    expect(H.selectionAsync).toHaveBeenCalledTimes(1);
    expect(light()).toBe(1);
    expect(onDragChange.mock.calls).toEqual([[true], [false]]);
  });

  it("맨 아래에서 맨 위로, 목록 밖까지 끌어도 안전하다", async () => {
    setup();
    drag(handle("셋"), 0, -900);
    await flush(1500);
    expect(order()).toEqual(["셋", "하나", "둘"]);
  });

  it("조금 움직였거나 되돌아와서 놓으면 그대로다", async () => {
    setup();
    drag(handle("둘"), 0, 12);
    await flush(1500);
    dragPath(handle("둘"), [[0, 40], [0, 68], [0, 20], [0, 0]]);
    await flush(1500);
    expect(order()).toEqual(["하나", "둘", "셋"]);
  });

  it("스크린리더: 위로/아래로 옮기기 동작, 맨 위에는 '위로'가 없다", () => {
    setup();
    const names = (n: string) => handle(n).props.accessibilityActions.map((a: { name: string }) => a.name);
    expect(names("하나")).toEqual(["down"]);
    expect(names("셋")).toEqual(["up"]);
    fireEvent(handle("셋"), "accessibilityAction", { nativeEvent: { actionName: "up" } });
    expect(order()).toEqual(["하나", "셋", "둘"]);
  });
});
