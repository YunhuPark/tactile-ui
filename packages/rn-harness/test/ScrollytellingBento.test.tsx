import { fireEvent, render, screen } from "@testing-library/react-native";
import { Text } from "react-native";
import { ScrollytellingBento } from "../tactile/ScrollytellingBento";
import { scrollTo } from "./gesture";
import { flush, H } from "./util";

const steps = [
  { title: "모으기", body: "흩어진 계좌를 한 곳에", tile: <Text>계좌</Text> },
  { title: "나누기", body: "목적별 통장으로 자동 분배", tile: <Text>분배</Text> },
  { title: "불리기", body: "남는 돈은 이자로", tile: <Text>이자</Text> },
];

function setup() {
  const onStep = jest.fn();
  render(<ScrollytellingBento steps={steps} stepExtent={360} onStep={onStep} header={<Text>헤더</Text>} />);
  fireEvent(screen.UNSAFE_getByProps({ scrollEventThrottle: 16 }).parent!.parent!, "layout", { nativeEvent: { layout: { x: 0, y: 0, width: 375, height: 800 } } });
  fireEvent(screen.getByText("헤더").parent!, "layout", { nativeEvent: { layout: { x: 0, y: 0, width: 375, height: 100 } } });
  return { onStep, sv: () => screen.UNSAFE_getByProps({ scrollEventThrottle: 16 }) };
}

describe("ScrollytellingBento", () => {
  it("스크롤한 만큼 단계가 바뀌며 selectionClick, 되감으면 이전 단계로", async () => {
    const { onStep, sv } = setup();
    const caption = () => screen.getByText(/^[123] \/ 3$/, { includeHiddenElements: true }).props.children.join("");
    expect(caption()).toBe("1 / 3");
    scrollTo(sv(), 100 + 200); // 진행 0.56 → 아직 1단계... floor(0.56+0.25)=0
    await flush(50);
    expect(H.selectionAsync).not.toHaveBeenCalled();
    scrollTo(sv(), 100 + 300); // 0.83 → 2단계
    await flush(50);
    expect(onStep).toHaveBeenLastCalledWith(1);
    expect(caption()).toBe("2 / 3");
    scrollTo(sv(), 100 + 720); // 3단계
    await flush(50);
    expect(onStep).toHaveBeenLastCalledWith(2);
    scrollTo(sv(), 100 + 100); // 되감기 → 1단계
    await flush(50);
    expect(onStep).toHaveBeenLastCalledWith(0);
    expect(H.selectionAsync).toHaveBeenCalledTimes(3);
  });

  it("스크린리더는 무대 대신 모든 단계 설명을 차례로 읽는다", () => {
    setup();
    expect(screen.getByLabelText("1단계, 모으기. 흩어진 계좌를 한 곳에")).toBeTruthy();
    expect(screen.getByLabelText("3단계, 불리기. 남는 돈은 이자로")).toBeTruthy();
    expect(screen.queryByText("계좌")).toBeNull(); // 무대(카드)는 접근성 트리에서 숨김
  });
});
