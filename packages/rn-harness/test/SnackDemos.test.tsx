import { render, screen } from "@testing-library/react-native";
import type { ComponentType } from "react";
import { AccessibilityInfo } from "react-native";
import { flush } from "./util";

// 웹 쇼케이스의 'Expo Go로 열기'가 Snack 의 App.tsx 로 넘기는 데모가 모션·키트마다 있고, 그대로 렌더되는지.
const registry = require("../../../registry.json") as {
  motions: { motionId: string; codePath: Record<string, string> }[];
  kits: { kitId: string; codePath: Record<string, string> }[];
};
const ids = [...registry.motions.map((m) => [m.motionId, m.codePath] as const), ...registry.kits.map((k) => [k.kitId, k.codePath] as const)]
  .filter(([, p]) => p["react-native"])
  .map(([id]) => id);

describe("Snack 데모", () => {
  beforeEach(() => {
    jest.spyOn(AccessibilityInfo, "announceForAccessibility").mockImplementation(() => {});
  });

  it.each(ids)("%s 데모가 렌더된다", async (id) => {
    const App = (require(`../snack/${id}`) as { default: ComponentType }).default;
    const { unmount } = render(<App />);
    await flush(100);
    expect(screen.toJSON()).toBeTruthy();
    unmount();
  });
});
