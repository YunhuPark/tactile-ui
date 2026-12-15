---
name: tactile-flow
description: Connect two React Native (Expo) screens so the move between them feels continuous — card-to-detail expansion with the Tactile HeroCard (no experimental shared transitions), and native edge-swipe / predictive back for stack routes, with haptics on entry. Use when the user runs /tactile-flow or asks to make navigation between two screens seamless.
argument-hint: "[화면A 파일] [화면B 파일]"
---

# /tactile-flow — 화면 간 확장 전환 + 스와이프 뒤로가기 (React Native)

입력: `$ARGUMENTS` = 출발 화면 A, 도착 화면 B.

## 원칙

- **Reanimated `sharedTransitionTag` 는 쓰지 않는다.** 아직 실험 단계(플래그 필요·플랫폼별 버그)라 `MOBILE_ANTI_SLOP.md` 가드레일에 어긋난다.
  대신 `templates/react-native/HeroCard.tsx` 가 카드 위치를 재서 그 자리에서 화면 전체로 키운다(내비게이션 라이브러리와 무관).
- 허용 목록(`expo-haptics` · `react-native-reanimated` · `react-native-gesture-handler`) 밖의 패키지를 추가하지 않는다.
  이미 쓰는 내비게이션(expo-router / React Navigation)은 그대로 두고 옵션만 고친다.

## 절차

1. A에서 B로 가는 지점을 찾는다: `router.push` / `<Link>` / `navigation.navigate`. 없으면 A의 목록 아이템·카드 `onPress` 를 진입점으로 제안하고 확인받는다.
2. **어느 방식인지 고른다.**

| 상황 | 방식 |
| :-- | :-- |
| B가 A의 카드 하나를 크게 보여 주는 상세(거래·상품·앨범 상세)이고, B에 깊은 하위 내비게이션이 없다 | **HeroCard 확장** — B를 라우트 대신 `renderDetail` 로 렌더 |
| B가 독립된 화면(딥링크 필요, 자체 스택·탭, 뒤로가기 기록 필요) | **스택 라우트 유지** — 네이티브 전환 + 스와이프 뒤로가기 설정 |

3. **HeroCard 확장:** `npx tactile-ui add hero-card` 로 템플릿을 가져온다.
   - A의 카드를 `<HeroCard accessibilityLabel="…" renderDetail={({ close }) => <B … onClose={close} />}>카드</HeroCard>` 로 감싼다.
   - B의 뒤로 버튼은 `close` 를 부른다. 아래로 끌어 내려도 닫힌다(템플릿 내장). Android 하드웨어 뒤로가기도 `Modal` 의 `onRequestClose` 로 닫힌다.
   - B 상단의 큰 요소(이미지·아이콘·금액)는 A 카드와 같은 모양·색으로 시작하게 맞춘다 — 확장 중 시선이 끊기지 않는다.
   - 앱 루트가 `<GestureHandlerRootView style={{ flex: 1 }}>` 로 감싸져 있는지 확인한다(expo-router 는 이미 감쌈).
   - 기존 B 라우트는 딥링크가 필요할 때만 남기고, 목록에서의 진입은 HeroCard 로 바꾼다.
4. **스택 라우트 유지:**
   - native-stack(`expo-router` 의 `Stack`, `@react-navigation/native-stack`)을 쓴다. JS stack 이면 native-stack 으로 바꾸자고 제안만 한다(의존성 교체는 사용자 확인 후).
   - B 화면 옵션: `animation: "default"`(iOS 기본 push, Android 기본 전환), `gestureEnabled: true`, iOS 는 `fullScreenGestureEnabled: true` 로 화면 어디서나 스와이프 뒤로가기.
   - 모달성 화면이면 `presentation: "modal"`(iOS 카드 시트) 또는 Tactile `StackedCardModal` 을 쓴다. 기본 전체 화면 모달은 금지.
   - Android 뒤로가기(예측형 뒤로가기 포함)는 OS와 네비게이터가 처리하게 둔다. `BackHandler` 로 가로채지 않는다(저장 안 한 입력 확인처럼 꼭 필요할 때만 `usePreventRemove`).
5. 햅틱: 진입 탭에서 `Haptics.impactAsync(Light)` (HeroCard 는 내장). 스와이프 뒤로가기 커밋에는 넣지 않는다(OS가 처리).
6. `npx tsc --noEmit` 으로 두 파일을 검증하고, 바꾼 진입점·방식·남긴 라우트를 사용자에게 짧게 보고한다.

## 금지

- HeroCard 안에 `ScrollView` 전체나 화면 전체를 넣지 않는다(카드 표면 + 썸네일 수준). 상세는 `renderDetail` 쪽에 둔다.
- 목록에서 `key` 없이 HeroCard 를 만들지 않는다(같은 카드가 두 번 펼쳐지는 흔한 원인).
- `animation: "none"` 이나 `gestureEnabled: false` 로 전환을 끄지 않는다. '동작 줄이기'는 템플릿과 OS가 처리한다.
