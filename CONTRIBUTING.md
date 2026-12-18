# Tactile에 기여하기

Tactile은 AI 코딩 에이전트가 만드는 모바일 UI에 **스프링 물리 · 햅틱 · 제스처**를 입히는 하네스입니다.
가장 반가운 기여는 **새 모션**입니다. 이 문서는 모션 하나를 추가할 때 필요한 것을 정리합니다.
아래 체크리스트 중 빠진 것이 있으면 CI의 `Registry` 검사가 이유와 함께 실패합니다.

## 개발 환경

| 도구 | 버전 |
|---|---|
| Node.js | 22.12 이상 (CI는 22 · 24) |
| Flutter | 3.47 이상 stable (`material_ui` 사용) |
| React Native 템플릿 | 별도 설치 없음 — `packages/rn-harness`에서 `npm ci` (RN 0.81 · React 19.1 · Jest) |

```bash
npm --prefix packages/cli ci        # CLI
npm --prefix apps/web ci            # 웹 쇼케이스
npm --prefix apps/web run dev       # http://localhost:3000
```

## 저장소 구조

| 경로 | 내용 |
|---|---|
| `registry.json` | 모션·키트 목록. **모든 것의 출발점** (CLI · 웹 · 검사가 모두 여기서 읽음) |
| `packages/skills/templates/flutter/` | Flutter 템플릿 원본 |
| `packages/skills/MOBILE_ANTI_SLOP.md` | 규칙 R1–R6 (모든 모션이 따라야 함) |
| `packages/cli/` | `npx tactile-ui` CLI |
| `packages/flutter-harness/` | 템플릿을 CLI로 설치해 `flutter analyze` · 위젯 테스트를 돌리는 검사 프로젝트 |
| `packages/skills/templates/react-native/` · `packages/skills/react-native/` | React Native 템플릿 원본과 RN용 규칙·커맨드 |
| `packages/rn-harness/` | RN 템플릿을 CLI로 설치해 `tsc --strict` · Jest를 돌리는 검사 프로젝트 |
| `apps/web/` | 쇼케이스 · AI Director (Next.js) |
| `scripts/check-registry.mjs` | 아래 체크리스트를 자동으로 확인 |

## 새 모션 체크리스트

예시: `pull-to-refresh` (Dart 파일 이름은 `pull_to_refresh.dart`)

### 1. `registry.json`에 등록

```json
{
  "motionId": "pull-to-refresh",
  "name": "Elastic Pull to Refresh",
  "category": "scroll",
  "status": "beta",
  "physics": { "stiffness": 320, "damping": 30, "threshold": 0.35 },
  "hapticPattern": [
    { "at": "threshold", "type": "mediumImpact" },
    { "at": "complete", "type": "lightImpact" }
  ],
  "rules": ["R1", "R3", "R4"],
  "codePath": { "flutter": "packages/skills/templates/flutter/pull_to_refresh.dart" }
}
```

- `category`: `scroll` · `gesture` · `sheet` · `navigation` · `data` · `delight`
- `status`: `planned`(아이디어만, 파일 없어도 됨) → `beta` → `stable`
- `hapticPattern.type`: `lightImpact` · `mediumImpact` · `heavyImpact` · `selectionClick`
- `rules`: `MOBILE_ANTI_SLOP.md`의 R1–R6, `/tactile-audit`의 T·D·A 항목

### 2. Flutter 템플릿 — `packages/skills/templates/flutter/<snake_case>.dart`

```dart
// Tactile · Elastic Pull to Refresh (당겨서 새로고침)
// Flutter 3.47+ (material_ui) · zero 3rd-party deps — 3.24–3.46 은 첫 import 를 package:flutter/material.dart 로
// MOBILE_ANTI_SLOP 규칙 1·3·4 — 임계점 mediumImpact, 스프링 복귀.
//
// PullToRefresh(onRefresh: () async => await api.reload(), child: list)
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
```

반드시 지킬 것:

- **파일 하나로 완결.** 다른 Tactile 템플릿에 의존하지 않습니다 (키트만 예외).
- **서드파티 패키지 금지.** `dart:*`, `package:flutter/*`, `package:material_ui/*`만 import합니다.
- **첫 package import는 `package:material_ui/material_ui.dart`.** CLI가 Flutter 3.24–3.46 프로젝트에서는 `package:flutter/material.dart`로 바꿔 씁니다.
- **스프링은 `SpringDescription`으로, 값은 파라미터로 열어 둡니다.** 기본값은 Crisp(320/30). 고정 `Duration` 애니메이션 대신 물리 시뮬레이션을 씁니다.
- **햅틱은 Tactile 매핑을 따릅니다.** 완료 `heavyImpact` · 임계점 `mediumImpact` · 스냅/탭 전환 `selectionClick` · 누름 `lightImpact`. 같은 순간에 두 번 울리지 않게 합니다.
- **`MediaQuery.disableAnimationsOf(context)`를 존중합니다.** 애니메이션 줄이기 설정이면 즉시 최종 상태로.
- **스크린리더로도 쓸 수 있어야 합니다.** 제스처 전용 동작에는 `Semantics(onTap: …)` 같은 대체 수단을 두고, 라벨이 두 번 읽히지 않게 합니다(`excludeSemantics`).
- 사용 예시 한 줄을 헤더 주석 마지막에 둡니다.

### 3. 위젯 테스트 — `packages/flutter-harness/test/<snake_case>_test.dart`

`helpers.dart`의 `pumpPhone`(375×812) · `frames`(16ms 프레임 진행)를 씁니다. 최소한 다음을 확인하세요.

- 정상 동작 (끝까지 밀기, 임계점 넘기기 등)
- 취소 동작 (임계점 전에 놓으면 원래대로, 콜백 없음)
- 접근성 대체 수단 (스크린리더 탭) 또는 `disableAnimations`

```bash
cd packages/flutter-harness
node prepare.mjs        # CLI 빌드 → registry 의 모든 모션을 lib/tactile/ 에 설치
flutter pub get
flutter analyze
flutter test
```

`prepare.mjs`는 `registry.json`을 읽어 설치하므로, 등록만 하면 검사 프로젝트에 자동으로 들어옵니다.

### 4. 웹 데모 — `apps/web`

- `components/motions/<이름>.tsx` (예: `slide-to-act.tsx`): 같은 물리값으로 동작하는 웹 버전 (`motion/react`, `useSpring`, `haptic()`)
- `lib/catalog.ts`: `ItemId`에 id 추가, `ITEMS`에 설명·햅틱·규칙·`try` 안내 추가
- `components/screens.tsx`: 데모 화면을 만들고 `SCREENS`에 등록

```bash
npm --prefix apps/web run lint
npm --prefix apps/web run build
```

### 5. 확인

```bash
node scripts/check-registry.mjs    # 체크리스트 자동 확인
npm --prefix packages/cli test     # CLI
```

## React Native 템플릿 추가 (기존 모션의 RN 버전)

1. `packages/skills/templates/react-native/<PascalCase>.tsx` — 첫 줄 `// Tactile · <이름>`, 둘째 줄 `// React Native 0.76+ (Expo SDK 52+) · …`.
   import 는 `react` · `react-native` · `expo-haptics` 가 기본. UI 스레드가 꼭 필요할 때만 `react-native-reanimated` · `react-native-gesture-handler` 를 쓰고, 그때는 `registry.json` 의 `"dependencies": { "react-native": [...] }` 에 적습니다(검사가 import 와 대조). 물리값·햅틱 순간은 Flutter 판과 같게, `AccessibilityInfo.isReduceMotionEnabled()` 를 존중하고 제스처에는 `accessibilityActions` 대체 조작을 둡니다.
2. `registry.json` 의 해당 모션 `codePath` 에 `"react-native": "packages/skills/templates/react-native/<PascalCase>.tsx"` 추가.
3. `packages/rn-harness/test/<PascalCase>.test.tsx` — `test/util.ts`(햅틱 목·`flush`)와 `test/gesture.ts`(`drag`·`dragPath`·`layout`·`scrollTo`·`stubWindowRect`)와, Gesture Handler 제스처는 `react-native-gesture-handler/jest-utils` 의 `fireGestureHandler`를 씁니다. 정상·취소·접근성 동작을 확인하세요.

```bash
cd packages/rn-harness
npm ci
node prepare.mjs        # CLI 빌드 → RN 템플릿이 있는 모든 모션을 tactile/ 에 설치
npm run typecheck
npm test
```

웹 쇼케이스의 코드 탭은 `registry.json` 을 읽어 React Native 버튼을 자동으로 켭니다.

## PR 규칙

- 모션 하나당 PR 하나를 권장합니다. 키트는 모션이 모두 들어간 뒤에 따로 올립니다. RN 키트 화면(`codePath["react-native"]`)은 구성 모션 템플릿만 import 해야 하고(검사가 확인), `packages/rn-harness/test/<Name>Kit.test.tsx` 가 필요합니다. RN 템플릿마다 웹 쇼케이스의 'Expo Go로 열기'가 쓰는 Snack 데모 `packages/skills/snack/<id>.tsx`(`export default function App()`, 템플릿은 `./tactile/` 에서 import)도 함께 넣어 주세요.
- PR 설명에 **영상이나 GIF**(실기기 또는 시뮬레이터)를 붙여 주세요. 모션은 글로 리뷰하기 어렵습니다.
- 커밋 메시지는 `motion: add pull-to-refresh`, `fix(slide-to-act): …`처럼 범위를 앞에 씁니다.
- npm 배포는 메인테이너가 합니다. PR에서 `packages/cli/package.json`의 버전은 올리지 마세요.

## 라이선스

기여한 코드는 저장소와 같은 [MIT 라이선스](LICENSE)로 배포됩니다.
