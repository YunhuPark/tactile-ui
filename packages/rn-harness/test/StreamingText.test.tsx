import { render, screen } from "@testing-library/react-native";
import { StreamingText } from "../tactile/StreamingText";
import { H, flush } from "./util";

const ANSWER = "좋아요. 세 줄로 정리했어요.";

describe("StreamingText", () => {
  it("한 글자씩 이어서 쓰고, 다 쓰면 한 번에 읽히며 selection 한 번", async () => {
    const onDone = jest.fn();
    render(<StreamingText text={ANSWER} charsPerSecond={50} onDone={onDone} />);
    expect(screen.getByLabelText("답을 쓰는 중")).toBeTruthy();
    await flush(200);
    const mid = screen.getByLabelText("답을 쓰는 중");
    expect(mid.props.accessibilityState.busy).toBe(true);
    await flush(800);
    const done = screen.getByLabelText(ANSWER);
    expect(done.props.accessibilityState.busy).toBe(false);
    expect(screen.queryByText("▍")).toBeNull();
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(H.selectionAsync).toHaveBeenCalledTimes(1);
  });

  it("글을 이어 붙이면 앞부분을 다시 쓰지 않는다", async () => {
    const { rerender } = render(<StreamingText text="첫 줄" charsPerSecond={50} />);
    await flush(300);
    expect(screen.getByLabelText("첫 줄")).toBeTruthy();
    rerender(<StreamingText text="첫 줄 다음 줄" charsPerSecond={50} />);
    await flush(20);
    expect(screen.getByLabelText("답을 쓰는 중").props.children[0].startsWith("첫 줄")).toBe(true);
    await flush(300);
    expect(screen.getByLabelText("첫 줄 다음 줄")).toBeTruthy();
  });
});
