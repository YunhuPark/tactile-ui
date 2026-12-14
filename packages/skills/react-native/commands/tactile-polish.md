---
name: tactile-polish
description: Refactor a plain React Native screen into a tactile one (spring physics, snapping sheets, rolling counters, slide-to-act, spring toggles, morphing buttons, synced haptics) using the Tactile templates that depend only on expo-haptics. Use when the user runs /tactile-polish or asks to make a screen feel like Toss/Apple.
argument-hint: "[파일 경로] [--persona crisp|bouncy|fluid]"
---

# /tactile-polish — 손맛 리팩토링 (React Native · Before → After)

대상: `$ARGUMENTS`. 페르소나 기본값은 `crisp` (stiffness 320 / damping 30).

## 원칙

- **동작(비즈니스 로직)은 바꾸지 않는다.** 콜백·상태·API 호출 순서는 그대로 두고 표현층만 교체한다.
- **허용 목록(`expo-haptics` · `react-native-reanimated` · `react-native-gesture-handler`) 밖의 패키지를 추가하지 않는다.** 뒤의 둘은 그 템플릿이 필요로 할 때만. 필요한 부품은 `templates/react-native/` 단일 파일을
  `npx tactile-ui add <id>` 로 프로젝트에 복사해 import 한다(이미 있으면 재사용).
- `MOBILE_ANTI_SLOP.md` 의 SDK 가드레일을 지킨다.

## 절차

1. `/tactile-audit` 체크리스트(`commands/tactile-audit.md`)로 먼저 진단한다. 결과 표를 사용자에게 짧게 보여준다.
2. 감점 항목마다 아래 처방표로 교체한다.

| 감점 | 교체 | 템플릿 (`add` id) |
| :-- | :-- | :-- |
| R1 숫자 즉시 교체 | `<RollingCounter value={x} suffix="원" style={...} />` | `RollingCounter.tsx` (`rolling-counter`) |
| R2 뻣뻣한 시트 | `<SnappingSheet detents={[0.3, 0.6, 0.9]}>…</SnappingSheet>` | `SnappingSheet.tsx` (`snapping-sheet`) |
| T3 확인창 결제 | `<SlideToAct label="밀어서 송금" onComplete={기존콜백} />` | `SlideToAct.tsx` (`slide-to-act`) |
| T4 기본 스위치 | `<SpringToggle value={on} onValueChange={setOn} accessibilityLabel="…" />` | `SpringToggle.tsx` (`spring-toggle`) |
| R5 버튼 안 스피너 | `<MorphingActionButton label="결제하기" onPress={기존콜백} />` | `MorphingActionButton.tsx` (`morphing-action-button`) |
| R5 데드엔드 로딩 | `<SkeletonSwitcher loading={…} skeleton={<Shimmer>…</Shimmer>}>` | `SkeletonShimmer.tsx` (`skeleton-shimmer`) |
| 리스트 행 삭제 버튼 | `<SwipeActionRow actions={[{ label: "삭제", color, onPress }]}>` | `SwipeActionRow.tsx` (`swipe-action-row`) |
| 숫자 TextInput 으로 수량·금액 | `<HapticStepper />` / `<HapticSlider step={…} />` | `HapticSlider.tsx` (`haptic-slider`) |
| T1 하드 라우트 (카드 → 상세) | `<HeroCard renderDetail={({ close }) => …}>카드</HeroCard>` | `HeroCard.tsx` (`hero-card`) |
| T1 하드 라우트 (검색창 → 검색 화면) | `<ContainerTransform renderClosed={(open) => …} renderOpen={(close) => …} />` | `ContainerTransform.tsx` (`container-transform`) |
| T2 고정 헤더 | `<CollapsingHeaderScrollView title="…">` | `CollapsingHeader.tsx` (`collapsing-sliver-header`) |
| R2 기본 전체 화면 모달 (`presentationStyle="pageSheet"` 없이) | `<StackedCardScope>` + `useStackedCardModal().open((close) => …)` | `StackedCardModal.tsx` (`stacked-card-modal`) |
| R4b `bounces={false}` 목록 + 기본 `RefreshControl` | `<RubberBandScrollView onRefresh={…}>` | `RubberBandRefresh.tsx` (`rubber-band-refresh`) |
| R3 햅틱 누락 | 규칙 3 표에 맞는 `Haptics.*` 를 콜백 첫 줄(눌림) 또는 성공 분기(완료)에 1회 | — |
| R4a 선형 이징 | `Animated.spring` + 페르소나 값, 또는 `Easing.out(Easing.cubic)` | — |
| D1 구식 터치 | `Pressable` + 눌림 스케일 0.97 | — |

3. 수정 후 프로젝트의 타입 검사(`npx tsc --noEmit`)와 린트를 실행한다. 오류가 0이 될 때까지 고친다. 실행하지 못했으면 그렇다고 명시한다.
4. 다시 audit 해서 점수 변화를 보여준다.

## 출력 형식

```
## Tactile Polish — app/(tabs)/index.tsx
Before 55 (Stiff) → After 95 (Tactile)

변경 요약
- 잔액 Text → RollingCounter (components/tactile/RollingCounter.tsx 추가)
- 송금 Alert.alert → SlideToAct, 완료 시 Heavy 햅틱
- ...

복사한 템플릿: components/tactile/RollingCounter.tsx, components/tactile/SlideToAct.tsx
tsc --noEmit: 오류 0
```

그다음 변경된 핵심 부분만 Before/After 코드 블록으로 1–2개 보여준다(파일 전체 덤프 금지).
