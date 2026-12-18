import { fireEvent, render, screen } from "@testing-library/react-native";
import { useState } from "react";
import { AccessibilityInfo, Pressable, Text } from "react-native";
import { StepWizard } from "../tactile/StepWizard";
import { H, flush } from "./util";

function Chips({ list, value, set }: { list: string[]; value: string | null; set: (v: string) => void }) {
  return (
    <>
      {list.map((x) => (
        <Pressable key={x} onPress={() => set(x)} accessibilityState={{ selected: value === x }}>
          <Text>{x}</Text>
        </Pressable>
      ))}
    </>
  );
}

function Host({ onDone }: { onDone: () => void }) {
  const [kind, setKind] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  return (
    <StepWizard
      steps={[
        { title: "어떤 걸 받으세요?", ready: kind !== null, content: <Chips list={["커트", "염색"]} value={kind} set={setKind} /> },
        { title: "언제 갈까요?", ready: time !== null, content: <Chips list={["오후 2시", "오후 4시"]} value={time} set={setTime} /> },
        { title: "이대로 예약할까요?", content: <Text>{`${kind} · ${time}`}</Text> },
      ]}
      finish={
        <Pressable onPress={onDone}>
          <Text>예약하기</Text>
        </Pressable>
      }
    />
  );
}

describe("StepWizard", () => {
  beforeEach(() => {
    jest.spyOn(AccessibilityInfo, "announceForAccessibility").mockImplementation(() => {});
  });

  it("고르기 전에는 다음이 눌리지 않고, 고르면 다음 질문으로 넘어간다", async () => {
    render(<Host onDone={() => {}} />);
    expect(screen.getByRole("progressbar", { name: "진행" }).props.accessibilityValue.now).toBe(1);
    expect(screen.getByRole("button", { name: "다음" }).props.accessibilityState.disabled).toBe(true);
    fireEvent.press(screen.getByText("다음"));
    expect(H.selectionAsync).not.toHaveBeenCalled();

    fireEvent.press(screen.getByText("염색"));
    fireEvent.press(screen.getByText("다음"));
    // 넘어가는 중에는 두 질문이 함께 있다
    // (빠지는 질문은 스크린리더에서 숨긴다)
    expect(screen.getByText("어떤 걸 받으세요?", { includeHiddenElements: true })).toBeTruthy();
    expect(screen.queryByText("어떤 걸 받으세요?")).toBeNull();
    expect(screen.getByText("언제 갈까요?")).toBeTruthy();
    await flush(1500);
    expect(screen.queryByText("어떤 걸 받으세요?", { includeHiddenElements: true })).toBeNull();
    expect(H.selectionAsync).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("progressbar", { name: "진행" }).props.accessibilityValue.now).toBe(2);
  });

  it("이전으로 돌아가고, 마지막 단계에서만 확정 버튼이 나온다", async () => {
    const done = jest.fn();
    render(<Host onDone={done} />);
    fireEvent.press(screen.getByText("염색"));
    fireEvent.press(screen.getByText("다음"));
    await flush(1500);
    fireEvent.press(screen.getByText("이전"));
    await flush(1500);
    expect(screen.getByText("어떤 걸 받으세요?")).toBeTruthy();
    fireEvent.press(screen.getByText("다음"));
    await flush(1500);
    fireEvent.press(screen.getByText("오후 4시"));
    fireEvent.press(screen.getByText("다음"));
    await flush(1500);
    expect(screen.queryByText("다음")).toBeNull();
    fireEvent.press(screen.getByText("예약하기"));
    expect(done).toHaveBeenCalledTimes(1);
  });
});
