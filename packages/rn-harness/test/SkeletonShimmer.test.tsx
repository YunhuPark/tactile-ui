import { render, screen } from "@testing-library/react-native";
import { Text } from "react-native";
import { Shimmer, SkeletonBox, SkeletonSwitcher, SkeletonText } from "../tactile/SkeletonShimmer";
import { flush } from "./util";

const skeleton = (
  <Shimmer>
    <SkeletonBox height={120} />
    <SkeletonText lines={3} />
  </Shimmer>
);

describe("SkeletonShimmer", () => {
  it("로딩 중에는 내용 모양의 자리만 보이고, 스크린리더는 '불러오는 중' 하나만 읽는다", () => {
    render(
      <SkeletonSwitcher loading skeleton={skeleton}>
        <Text>피드</Text>
      </SkeletonSwitcher>,
    );
    expect(screen.queryByText("피드")).toBeNull();
    expect(screen.getAllByTestId("tactile-skeleton")).toHaveLength(4); // 상자 1 + 줄 3
    const bar = screen.getByRole("progressbar", { name: "불러오는 중" });
    expect(bar.props.accessible).toBe(true);
    expect(bar.props.accessibilityState.busy).toBe(true);
  });

  it("로딩이 끝나면 자리 대신 내용이 페이드로 나타난다", async () => {
    const { rerender } = render(
      <SkeletonSwitcher loading skeleton={skeleton}>
        <Text>피드</Text>
      </SkeletonSwitcher>,
    );
    rerender(
      <SkeletonSwitcher loading={false} skeleton={skeleton}>
        <Text>피드</Text>
      </SkeletonSwitcher>,
    );
    await flush(500);
    expect(screen.getByText("피드")).toBeTruthy();
    expect(screen.queryAllByTestId("tactile-skeleton")).toHaveLength(0);
  });
});
