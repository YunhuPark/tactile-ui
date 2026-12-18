# tactile-ui

AI 코딩 에이전트(Claude Code · Cursor · Codex)에 **모바일 UX·모션 하네스**를 설치합니다.
안티 슬롭 규칙, `/tactile-*` 스킬, 서드파티 의존성 0개의 Flutter 모션 템플릿과 React Native(Expo) 템플릿이 들어 있습니다.

```bash
npx tactile-ui init
```

Flutter 또는 React Native 프로젝트 루트에서 실행하세요. 프로젝트 종류는 자동으로 감지합니다(`--framework flutter|react-native`로 지정 가능). Node 22.12 이상이 필요합니다.

**라이브 데모:** https://tactile-ui-gules.vercel.app — 모든 모션을 폰 화면에서 직접 만져 보고, AI Director로 앱 스펙을 만들 수 있습니다.

## 명령

| 명령 | 하는 일 |
|---|---|
| `init` | `.tactile/`에 규칙·명령·템플릿을 넣고, 감지한 에이전트에 스킬을 연결 |
| `add <id...>` | 모션·키트를 복사 — Flutter `lib/tactile/`, React Native `components/tactile/` |
| `scaffold --spec app-spec.json` | AI App Director 스펙으로 App Shell과 필요한 모션 생성 (Flutter `lib/tactile/app_shell.dart` · React Native `components/tactile/AppShell.tsx`) |
| `list` | 쓸 수 있는 모션·키트 목록 |

공통 옵션: `--dry-run`(미리 보기), `--cwd <dir>`, `init -y`(질문 없이 감지 결과로 설치), `init -a claude,cursor,codex`.

## 모션 49종 + 키트 8종

`rolling-counter` · `slide-to-act` · `snapping-sheet` · `collapsing-sliver-header` · `hero-card` · `swipe-action-row` · `morphing-action-button` · `spring-toggle` · `rubber-band-refresh` · `tactile-keypad` · `haptic-slider` · `scrubbing-chart` · `confetti-burst` · `swipe-card-deck` · `context-menu` · `floating-pill` · `magnetic-fab` · `skeleton-shimmer` · `container-transform` · `sticky-tab-sync` · `pinch-zoom` · `scrollytelling-bento` · `parallax-card` · `stacked-card-modal` · `reorder-list` · `undo-snackbar` · `expandable-tile` · `shake-field` · `snap-carousel` · `filter-chips` · `wheel-picker` · `double-tap-like` · `coach-mark` · `onboarding-intro` · `gooey-segmented` · `fan-card-stack` · `progress-ring` · `live-tracker` · `step-wizard` · `flip-card` · `streaming-text` · `value-flash` · `breathing-circle` · `floating-hearts` · `mini-player` · `drag-pin` · `scan-frame` · `hold-compare` · `page-turn`, 그리고 이를 조립한 `fintech-wallet` · `secure-onboarding` · `social-discovery` · `delivery-status` · `local-market` · `health-habit` · `media-reader` · `ai-assistant` 키트.
모든 모션은 스프링 물리와 햅틱 규칙(완료=heavy, 임계=medium, 스냅/탭=selection, 누름=light)을 따르고, `MediaQuery.disableAnimationsOf`를 존중합니다.

Flutter 3.47+는 `material_ui`를 씁니다. `pubspec.yaml`에 `material_ui`가 없으면(3.24–3.46) import를 `package:flutter/material.dart`로 자동으로 바꿉니다.

## React Native (Expo)

`package.json`에 `react-native`가 있으면 RN용 규칙·`/tactile-audit`·`/tactile-polish`·`/tactile-flow`·`/tactile-scaffold`와 아래 템플릿을 설치합니다.
대부분의 템플릿은 RN 기본 `Animated`·`PanResponder`와 `expo-haptics`만 씁니다(RN 0.76+ · Expo SDK 52+). 스크롤·제스처·화면 전환을 UI 스레드에서 처리해야 하는 템플릿은 Expo 기본 포함인 `react-native-reanimated`·`react-native-gesture-handler`도 씁니다. `add`가 프로젝트에 없는 패키지만 골라 설치 명령을 알려 줍니다.

```bash
npx expo install expo-haptics
npx tactile-ui add slide-to-act rolling-counter   # → components/tactile/
npx tactile-ui scaffold --spec app-spec.json      # → components/tactile/AppShell.tsx (탭바 + 2–4개 화면)
```

모든 모션(49종)에 RN 템플릿이 있습니다: `spring-toggle` · `rolling-counter` · `slide-to-act` · `snapping-sheet` · `morphing-action-button` · `swipe-action-row` · `haptic-slider` · `skeleton-shimmer` · `tactile-keypad` · `confetti-burst`, 그리고 Reanimated를 쓰는 `collapsing-sliver-header` · `sticky-tab-sync` · `pinch-zoom` · `swipe-card-deck` · `hero-card` · `container-transform` · `floating-pill` · `magnetic-fab` · `parallax-card` · `rubber-band-refresh` · `scrubbing-chart` · `scrollytelling-bento` · `stacked-card-modal`, 그리고 expo-haptics만 쓰는 `context-menu` · `reorder-list` · `undo-snackbar` · `expandable-tile` · `shake-field` · `snap-carousel` · `filter-chips` · `wheel-picker` · `double-tap-like` · `coach-mark` · `onboarding-intro` · `gooey-segmented` · `fan-card-stack` · `progress-ring` · `live-tracker` · `step-wizard` · `flip-card` · `streaming-text` · `value-flash` · `breathing-circle` · `floating-hearts` · `mini-player` · `drag-pin` · `scan-frame` · `hold-compare` · `page-turn`. 스타터 키트 8종도 모두 RN 화면이 있습니다(`add <kitId>` 가 구성 템플릿까지 함께 복사).
나머지는 `tactile-ui list`의 `RN` 표시로 확인하세요. 모두 '동작 줄이기' 설정과 스크린리더 대체 조작을 지원합니다.

## 라이선스

MIT
