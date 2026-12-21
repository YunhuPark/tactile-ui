import { render, screen } from "@testing-library/react-native";
import { Text } from "react-native";
import { CollapsingHeaderScrollView } from "../tactile/CollapsingHeader";
import { scrollTo } from "./gesture";
import { flush, H } from "./util";

const scroll = (y: number) => scrollTo(screen.UNSAFE_getByProps({ scrollEventThrottle: 16 }), y);

describe("CollapsingHeader", () => {
  function setup() {
    render(
      <CollapsingHeaderScrollView title="내 자산" subtitle="하늘뱅크 통장">
        <Text>목록</Text>
      </CollapsingHeaderScrollView>,
    );
    const [large, small] = screen.getAllByText("내 자산", { includeHiddenElements: true });
    return { large, small };
  }

  /** 글자를 감싼 Animated.View (접힐 때 흐려지는 칸) */
  const block = (n: ReturnType<typeof setup>["large"]) => {
    let p = n.parent;
    while (p && !p.props.jestAnimatedStyle) p = p.parent;
    return p!;
  };

  it("처음엔 큰 타이틀만 보이고, 스크린리더는 큰 타이틀을 헤더로 한 번만 읽는다", () => {
    const { large, small } = setup();
    expect(large.props.accessibilityRole).toBe("header");
    expect(small.props.accessibilityElementsHidden).toBe(true);
    expect(small).toHaveAnimatedStyle({ opacity: 0 });
    expect(screen.getAllByText("내 자산")).toHaveLength(1); // 숨긴 작은 타이틀은 접근성 트리에 없음
  });

  it("접히는 거리(120-52)만큼 스크롤하면 작은 타이틀이 나타나고 큰 타이틀은 사라진다 — 햅틱 없음", async () => {
    const { large, small } = setup();
    scroll(68);
    await flush(100);
    expect(small).toHaveAnimatedStyle({ opacity: 1 });
    expect(block(large)).toHaveAnimatedStyle({ opacity: 0 }, { shouldMatchAllProps: false });
    expect(H.selectionAsync).not.toHaveBeenCalled();
    expect(H.impactAsync).not.toHaveBeenCalled();
  });
});
