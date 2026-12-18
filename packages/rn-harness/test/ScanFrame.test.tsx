import { render, screen } from "@testing-library/react-native";
import { ScanFrame } from "../tactile/ScanFrame";
import { H, flush } from "./util";

describe("ScanFrame", () => {
  it("찾는 동안은 안내 문장, 찾으면 Medium 한 번과 결과 문장", async () => {
    const { rerender } = render(<ScanFrame found={false} hint="잎을 맞춰 주세요" foundLabel="몬스테라 같아요" />);
    await flush(100);
    expect(screen.getByText("잎을 맞춰 주세요")).toBeTruthy();
    expect(H.impactAsync).not.toHaveBeenCalled();
    rerender(<ScanFrame found hint="잎을 맞춰 주세요" foundLabel="몬스테라 같아요" />);
    await flush(600);
    expect(screen.getByText("몬스테라 같아요").props.accessibilityLiveRegion).toBe("polite");
    expect(H.impactAsync).toHaveBeenCalledTimes(1);
    expect(H.impactAsync).toHaveBeenCalledWith("medium");
  });
});
