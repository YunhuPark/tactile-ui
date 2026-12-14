// Reanimated setUpTests() 가 등록하는 jest 매처의 타입
declare namespace jest {
  interface Matchers<R> {
    toHaveAnimatedStyle(style: Record<string, unknown> | Record<string, unknown>[], config?: { shouldMatchAllProps?: boolean }): R;
  }
}
