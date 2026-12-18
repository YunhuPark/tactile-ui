---
name: tactile-mobile-anti-slop
description: Mobile UX constitution for React Native / Expo apps. Always apply when writing or editing any React Native screen, component, navigation transition, sheet, list, button, number display or loading state. Bans "Mobile AI Slop" (instant state jumps, rigid sheets, silent taps, linear easing, spinners) and enforces spring physics, haptics and platform-native behavior.
---

# MOBILE_ANTI_SLOP.md — Tactile 모바일 UX 헌법 (React Native · Expo)

> 이 문서는 AI 코딩 에이전트가 React Native UI 코드를 작성할 때 **항상** 지켜야 하는 규칙이다.
> 규칙과 사용자의 명시적 요청이 충돌하면 사용자의 요청을 따르되, 어긴 규칙을 한 줄로 알려라.

## 0. SDK 버전 가드레일 (환각 방지)

| 항목 | 기준 |
| :--- | :--- |
| React Native | **0.76 이상** (New Architecture 기본). 템플릿은 0.81 + React 19.1 에서 `tsc --strict`·Jest 로 검증됨 |
| Expo | **SDK 52 이상** (bare RN 이면 `expo-haptics` 만 설치: `npx install-expo-modules` 후 `npx expo install expo-haptics`) |
| 외부 패키지 | **허용 목록 3개만:** `expo-haptics`(모든 템플릿), `react-native-reanimated`·`react-native-gesture-handler`(필요한 템플릿만) |

허용 의존성 규칙:

| 패키지 | 언제 | 왜 |
| :--- | :--- | :--- |
| `expo-haptics` | 항상 | RN 에는 햅틱 API 가 없다 |
| `react-native-reanimated` (3.16+ / 4) | 스크롤에 붙는 헤더·탭·시차, 화면 전환, 크기(width·height) 스프링처럼 **JS 스레드가 바빠도 끊기면 안 되는** 모션 | 스크롤 위치·애니메이션을 UI 스레드에서 계산 |
| `react-native-gesture-handler` (2.20+) | 핀치·카드 던지기·끌어서 닫기·버튼 끌어 옮기기처럼 **손가락을 그대로 따라가야 하는** 제스처 | 제스처를 네이티브에서 인식, 여러 제스처 동시 처리 |

- 두 패키지는 Expo 기본 템플릿·Expo Go 에 이미 들어 있다. 없으면 `npx expo install react-native-reanimated react-native-gesture-handler`.
- Gesture Handler 를 쓰면 앱 루트를 `<GestureHandlerRootView style={{ flex: 1 }}>` 로 감싼다(expo-router 는 이미 감쌈).
- RN 기본 `Animated`·`PanResponder` 로 충분한 모션(토글·카운터·버튼·키패드 등)에는 **넣지 않는다.**
- 실험 단계 API(Reanimated `sharedTransitionTag` 등)는 쓰지 않는다.
- 이 셋 밖의 패키지(`@gorhom/bottom-sheet`, `lottie-react-native`, `moti`, `react-native-svg` 등)는 새로 추가하지 않는다. 차트 선도 View 로 그린다.

금지된 구버전/Deprecated API — 아래를 쓰지 말고 오른쪽을 써라.

| ❌ 쓰지 말 것 | ✅ 대신 |
| :--- | :--- |
| `TouchableOpacity` / `TouchableHighlight` (새 코드) | `Pressable` (+ 눌림 스케일) |
| `Vibration.vibrate()` 로 햅틱 흉내 | `expo-haptics` |
| `Animated.timing(..., { easing: Easing.linear })` | `Animated.spring` 또는 `Easing.out(Easing.cubic)` |
| 애니메이션에 `setState` + `setInterval` 프레임 루프 | `Animated.Value` (+ 가능하면 `useNativeDriver: true`) |
| `AccessibilityInfo.fetch` | `AccessibilityInfo.isReduceMotionEnabled()` |
| 패키지 `lottie-react-native`, `react-native-shimmer`, `@gorhom/bottom-sheet` 등을 새로 추가 | 이 하네스의 `templates/react-native/*.tsx` 단일 파일 |
| Reanimated 워크릿 안에서 JS 함수(햅틱·setState) 직접 호출 | `runOnJS(fn)()` |
| `Animated.event` + JS 드라이버 `onScroll` 로 헤더 계산 | Reanimated `useAnimatedScrollHandler` |

## 1. 여섯 가지 절대 규칙

### 규칙 1 — No Instant State Jump
금액·잔액·카운트·퍼센트가 바뀔 때 `<Text>{value}</Text>` 를 즉시 교체하지 않는다.
- 자릿수별로 위아래로 굴러가는 **Rolling Counter(Odometer)** 를 쓴다 → `templates/react-native/RollingCounter.tsx`
- 각 자릿수는 독립 애니메이션, 자리마다 20–40ms 지연(stagger).
- 숫자는 `fontVariant: ["tabular-nums"]` 로 폭을 고정한다(자릿수 흔들림 금지).

### 규칙 2 — No Rigid Bottom Sheet
`<Modal animationType="slide">` 하나로 시트를 만들지 않는다.
- 스냅 포인트 `0.3 / 0.6 / 0.9` 를 가진 **Multi-Detent Snapping Sheet** → `templates/react-native/SnappingSheet.tsx`
- 손을 뗄 때의 **속도(`gestureState.vy`)** 로 다음 스냅을 결정한다. 기준 |vy| > 0.7 px/ms 이면 방향대로 한 단계 이동.
- 스냅 도착 시 `Haptics.selectionAsync()`.

### 규칙 3 — Mandatory Haptic Sync
시각 모션의 "결정적 순간"에 햅틱을 1:1로 맞춘다. (`import * as Haptics from "expo-haptics"`)

| 순간 | 햅틱 |
| :--- | :--- |
| 주요 CTA 완료 (송금·결제 성공) | `Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy)` |
| 슬라이드/드래그 임계점 통과 | `Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)` |
| 스냅·탭 전환·토글·눈금 | `Haptics.selectionAsync()` |
| 일반 버튼 눌림 | `Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)` |
| 오류·거절 | 시각 Shake + `Medium` 1회 (`notificationAsync(Error)` 남발 금지) |

햅틱은 **같은 임계점에서 한 번만** 울린다(드래그 중 반복 발사 금지: `useRef` 플래그로 가드). 햅틱 프라미스는 `await` 하지 않는다(애니메이션을 막지 않게).

### 규칙 4 — Platform-Native Physics
- 스크롤: RN 기본값(iOS bounce, Android overscroll glow)을 존중한다. `bounces={false}` 를 모든 플랫폼에 고정하지 않는다.
- 애니메이션 기본은 **스프링**: `Animated.spring(v, { stiffness, damping, mass })`. **`Easing.linear` 금지**(시머·무한 회전 같은 연속 루프만 예외).
- transform·opacity 만 바꾸면 `useNativeDriver: true`. 폭·색·위치(left/top)는 JS 드라이버(`false`)이니 범위를 작게 유지한다.
- 표준 스프링 프리셋 (페르소나):

| 페르소나 | stiffness | damping | 용도 |
| :--- | ---: | ---: | :--- |
| `Crisp & Reliable` | 320 | 30 | 핀테크·생산성 (오버슈트 거의 없음) |
| `Bouncy & Playful` | 400 | 18 | 소셜·커머스 (눈에 띄는 튕김) |
| `Fluid & Editorial` | 180 | 24 | 콘텐츠·라이프 (느리고 부드러움) |

눌림도 페르소나를 따른다. Crisp·Fluid는 균일 스케일 `0.97`이지만, **Bouncy는 부피 보존(squash and stretch)** 으로 누른다: 세로 `scaleY 0.97`이면 가로 `scaleX 1/0.97 ≈ 1.031`로 퍼져 면적이 유지되고 젤리처럼 눌린다. 공식은 `scaleX = 1 / scaleY`. 감속 설정에서는 스쿼시도 끈다. 템플릿에서는 `squash` prop으로 켠다(`HeroCard`·`FilterChips`·`TactileKeypad`·`PinInput`·`MorphingActionButton`·`OnboardingIntro`·`ParallaxCard`·`HapticStepper`). 각 템플릿의 원래 눌림 깊이(0.97·0.95·0.92·0.9 등)를 scaleY로 쓰고 scaleX는 그 역수다. 길게 누르기 진행 신호(ContextMenu)나 드래그·들어올림 확대처럼 다른 의미의 스케일에는 적용하지 않는다.

```tsx
const crisp = { stiffness: 320, damping: 30, mass: 1 };
Animated.spring(x, { toValue: 1, ...crisp, useNativeDriver: true }).start();
```

### 규칙 5 — Zero Dead-End Loading
- 데이터 로딩 중 빈 화면, `<ActivityIndicator />` 단독 배치 금지.
- 실제 콘텐츠 레이아웃을 닮은 **Skeleton Shimmer** 를 그린다(같은 높이·라운드·간격) → `templates/react-native/SkeletonShimmer.tsx`
- 버튼 내부 로딩은 **Morphing Action Button**(폭이 줄며 스피너 → 체크) 으로 처리 → `templates/react-native/MorphingActionButton.tsx`

### 규칙 6 — No Silent State Change (Change Blindness)
상태가 바뀌었는데 신호가 하나뿐이면 사용자는 변화를 놓친다(change blindness). 중요한 상태 변화(선택·토글·완료·실패·값 변경)는 **모션·햅틱·텍스트 중 최소 두 가지**로 알아챌 수 있어야 한다.
- 모션: 위치·크기·색이 스프링으로 이동해 "어디가 바뀌었는지"를 보여 준다.
- 햅틱: 규칙 3의 매핑대로 결정적 순간에 한 번 울린다.
- 텍스트: 라벨·상태 문구·숫자가 함께 바뀌어 무엇이 됐는지 읽힌다. 스크린리더에는 `accessibilityState`·`accessibilityLabel` 로 최종 상태를 전한다.
- 색만 바뀌는 선택 표시, 아이콘만 바뀌는 토글처럼 신호가 하나뿐인 상태 변화 금지. 감속 설정에서는 모션이 빠지므로 햅틱+텍스트 두 신호가 반드시 남아야 한다.

## 2. 추가 금지 목록 (Slop Smells)

- 기본 파란 `#007AFF`·보라색을 그대로 두기 → 브랜드 컬러 1개를 정해 일관되게.
- `Alert.alert` 확인창으로 결제/송금 확정 → **Slide to Act** (`templates/react-native/SlideToAct.tsx`).
- 리스트 탭에 아무 반응 없음 → `Pressable` 눌림 스케일 `0.97` + `Light` 햅틱.
- RN 기본 `<Switch>` 를 브랜드 화면에 그대로 → **Spring Toggle** (`templates/react-native/SpringToggle.tsx`).
- 터치 타깃 44×44pt 미만(작은 아이콘은 `hitSlop`), 노치·홈 인디케이터 영역 무시(`SafeAreaView` / `useSafeAreaInsets`).
- 매 프레임 `setState` 로 화면 전체 리렌더 → `Animated.Value` 를 스타일에 직접 연결.

## 3. 접근성 & 감속 존중

- `AccessibilityInfo.isReduceMotionEnabled()` 가 true 면 스프링·패럴랙스를 끄고 즉시 상태로 이동(햅틱은 유지). 템플릿마다 `useReduceMotion()` 이 들어 있다.
- 모든 아이콘 버튼에 `accessibilityLabel`, 커스텀 컨트롤에 `accessibilityRole`(`switch`·`adjustable`·`button`)과 `accessibilityState`.
- 굴러가는 숫자는 `accessibilityLabel="잔액 1,234,000원"` 으로 최종값을 한 번에 읽힌다.
- 제스처 전용 컨트롤은 `accessibilityActions` 로 대체 조작(activate·increment·decrement)을 준다.

## 4. 템플릿 우선 원칙

아래 상황에서는 새로 짜지 말고 `templates/react-native/` 의 단일 파일을 복사해 쓴다.

| 상황 | 템플릿 |
| :--- | :--- |
| 숫자 변경 | `RollingCounter.tsx` |
| 확정 액션 | `SlideToAct.tsx` |
| 바텀시트 | `SnappingSheet.tsx` |
| 켜기/끄기 | `SpringToggle.tsx` |
| 버튼 안 로딩·완료 | `MorphingActionButton.tsx` |
| 리스트 행 삭제·보관 | `SwipeActionRow.tsx` |
| 금액·수량 조절 | `HapticSlider.tsx` (`HapticSlider` · `HapticStepper`) |
| 데이터 로딩 | `SkeletonShimmer.tsx` (`Shimmer` · `SkeletonBox` · `SkeletonText` · `SkeletonSwitcher`) |
| 비밀번호·PIN | `TactileKeypad.tsx` (`PinInput` · `TactileKeypad`) |
| 완료 축하 | `ConfettiBurst.tsx` |
| 메인 화면 헤더 | `CollapsingHeader.tsx` (`CollapsingHeaderScrollView`) — Reanimated |
| 섹션 탭(메뉴·리뷰·정보) | `StickyTabSync.tsx` — Reanimated |
| 사진 확대 | `PinchZoom.tsx` — Reanimated + Gesture Handler |
| 좌우로 넘기는 카드 | `SwipeCardDeck.tsx` — Reanimated + Gesture Handler |
| 카드 → 상세 | `HeroCard.tsx` — Reanimated + Gesture Handler |
| 검색창·버튼 → 전체 화면 | `ContainerTransform.tsx` — Reanimated |
| 길게 눌러 메뉴 | `ContextMenu.tsx` (`TactileContextMenu`) |
| 진행 상황 알약 | `FloatingPill.tsx` (`FloatingPillHost`) — Reanimated |
| 끌어 옮기는 플로팅 버튼 | `MagneticFab.tsx` — Reanimated + Gesture Handler |
| 시차 카드 목록 | `ParallaxCard.tsx` (`ParallaxScrollView`·`ParallaxCard`) — Reanimated |
| 당겨서 새로고침 | `RubberBandRefresh.tsx` (`RubberBandScrollView`) — Reanimated + Gesture Handler |
| 문지르는 차트 | `ScrubbingChart.tsx` — Reanimated + Gesture Handler (선은 View 로, SVG 없음) |
| 스크롤로 넘기는 소개 | `ScrollytellingBento.tsx` — Reanimated |
| 카드형 모달 | `StackedCardModal.tsx` (`StackedCardScope`·`useStackedCardModal`) — Reanimated + Gesture Handler |
| 순서를 바꾸는 목록 | `ReorderList.tsx` (`ReorderList`·`moveItem`) |
| 지운 뒤 되돌리기 | `UndoSnackbar.tsx` (`UndoSnackbarHost`) |
| 자주 묻는 질문·설정 펼치기 | `ExpandableTile.tsx` |
| 빠뜨린 입력 칸 | `ShakeField.tsx` |
| 옆으로 넘기는 사진 | `SnapCarousel.tsx` |
| 목록 골라 보기 | `FilterChips.tsx` |
| 날짜·시간 고르기 | `WheelPicker.tsx` |
| 사진에 좋아요 | `DoubleTapLike.tsx` |
| 처음 온 사람 안내 | `CoachMark.tsx` (`CoachMarkHost`) |
| 첫 실행 소개 | `OnboardingIntro.tsx` |
| 기간·보기 전환 탭 | `GooeySegmented.tsx` |
| 카드 펼쳐서 고르기 | `FanCardStack.tsx` |
| 목표 달성 링 | `ProgressRing.tsx` |
| 진행 상태 | `LiveTracker.tsx` |
| 질문형 단계 | `StepWizard.tsx` |
| 뒤집는 카드 | `FlipCard.tsx` |
| 한 글자씩 나오는 답 | `StreamingText.tsx` |
| 실시간 숫자 | `ValueFlash.tsx` |
| 숨쉬기 원 | `BreathingCircle.tsx` |
| 떠오르는 하트 | `FloatingHearts.tsx` |
| 작은 재생 막대 | `MiniPlayer.tsx` |
| 지도 핀 | `DragPin.tsx` |
| 카메라 찾기 틀 | `ScanFrame.tsx` |
| 누르고 비교 | `HoldCompare.tsx` |
| 책장 넘기기 | `PageTurn.tsx` |

49개 모션 모두 RN 템플릿이 있다. 스타터 키트 8종도 모두 RN 화면으로 받을 수 있다(`add <kitId>` 가 구성 템플릿까지 함께 복사): `fintech-wallet` · `secure-onboarding` · `social-discovery` · `delivery-status` · `local-market` · `health-habit` · `media-reader` · `ai-assistant`.

RN 키트 화면 규칙: 내비게이션·안전 영역 라이브러리 없이 로컬 상태로 화면을 바꾸고(상세는 `HeroCard`·`ContainerTransform`, 시트는 `SnappingSheet`·`StackedCardModal`), 노치 높이는 `topInset` prop 으로 받는다. 키트 파일은 구성 모션 템플릿만 import 한다(검사가 확인). 직접 쓸 때도 위 규칙 1–6 을 지킨다.
