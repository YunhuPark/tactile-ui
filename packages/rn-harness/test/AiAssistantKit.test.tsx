import { fireEvent, render, screen } from "@testing-library/react-native";
import { AccessibilityInfo } from "react-native";
import { AssistantWorkspace } from "../tactile/AiAssistantKit";
import { stubWindowRect } from "./gesture";
import { flush, H, medium } from "./util";

describe("AiAssistantKit", () => {
  beforeEach(() => {
    jest.spyOn(AccessibilityInfo, "announceForAccessibility").mockImplementation(() => {});
  });

  it("추천 칩은 selectionClick, 답변 자리엔 스켈레톤 → 답변 + 후속 칩", async () => {
    const onAsk = jest.fn((p: string) => new Promise<string>((r) => setTimeout(() => r(`답: ${p}`), 500)));
    render(<AssistantWorkspace onAsk={onAsk} />);
    expect(screen.getByRole("header", { name: "무엇을 도와드릴까요?" })).toBeTruthy();
    fireEvent.press(screen.getByRole("button", { name: "회의록 요약해 줘" }));
    expect(H.selectionAsync).toHaveBeenCalledTimes(1);
    await flush(100);
    expect(screen.getByLabelText("답변을 만드는 중")).toBeTruthy();
    await flush(800);
    expect(screen.getByText("답: 회의록 요약해 줘")).toBeTruthy();
    fireEvent.press(screen.getByRole("button", { name: "더 짧게" }));
    await flush(800);
    expect(onAsk).toHaveBeenLastCalledWith("더 짧게: 회의록 요약해 줘");
    expect(screen.getByText("답: 더 짧게: 회의록 요약해 줘")).toBeTruthy();
    expect(screen.getAllByRole("button", { name: "더 짧게" })).toHaveLength(1); // 후속 칩은 마지막 답에만
  });

  it("실패하면 mediumImpact + 다시 시도, 다시 시도하면 답이 온다", async () => {
    let fail = true;
    const onAsk = jest.fn(async () => {
      if (fail) throw new Error("x");
      return "이제 됐어요";
    });
    render(<AssistantWorkspace onAsk={onAsk} />);
    fireEvent.press(screen.getByRole("button", { name: "메일 다듬어 줘" }));
    await flush(500);
    expect(medium()).toBe(1);
    expect(screen.getByText("답변을 만들지 못했어요")).toBeTruthy();
    fail = false;
    fireEvent.press(screen.getByRole("button", { name: "다시 시도" }));
    await flush(500);
    expect(screen.getByText("이제 됐어요")).toBeTruthy();
  });

  it("입력창 → 작성 화면: 비어 있으면 보내기 비활성, 보내면 닫히고 질문이 올라간다", async () => {
    const onAsk = jest.fn(async () => "네");
    render(<AssistantWorkspace onAsk={onAsk} />);
    const input = screen.getByRole("button", { name: "질문 쓰기" });
    stubWindowRect(input, 16, 700, 343, 56);
    fireEvent.press(input);
    await flush(600);
    expect(screen.getByRole("button", { name: "보내기" }).props.accessibilityState.disabled).toBe(true);
    fireEvent.changeText(screen.getByLabelText("질문"), "내일 날씨 알려줘");
    fireEvent.press(screen.getByRole("button", { name: "보내기" }));
    await flush(800);
    expect(onAsk).toHaveBeenCalledWith("내일 날씨 알려줘");
    expect(screen.queryByLabelText("질문")).toBeNull();
    expect(screen.getByText("내일 날씨 알려줘")).toBeTruthy();
    expect(screen.getByText("네")).toBeTruthy();
  });

  it("답변을 길게 누르면 메뉴: onCopy 가 있을 때만 '복사'", async () => {
    const onCopy = jest.fn();
    render(<AssistantWorkspace onAsk={async () => "복사할 답"} onCopy={onCopy} />);
    fireEvent.press(screen.getByRole("button", { name: "주말 아이디어 3개" }));
    await flush(300);
    const target = screen.getByText("복사할 답");
    stubWindowRect(target, 16, 200, 343, 80);
    fireEvent(screen.getAllByHintText("길게 눌러 메뉴 열기")[0], "longPress");
    await flush(400);
    fireEvent.press(screen.getByRole("menuitem", { name: "복사" }));
    await flush(400);
    expect(onCopy).toHaveBeenCalledWith("복사할 답");
  });
});
