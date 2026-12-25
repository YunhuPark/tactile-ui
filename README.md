# Tactile

[![CI](https://github.com/YunhuPark/tactile-ui/actions/workflows/ci.yml/badge.svg)](https://github.com/YunhuPark/tactile-ui/actions/workflows/ci.yml) [![npm](https://img.shields.io/npm/v/tactile-ui)](https://www.npmjs.com/package/tactile-ui)

> 웹에 Impeccable이 있다면, 모바일 앱에는 Tactile이 있다.

AI 코딩 에이전트(Claude Code · Cursor · Codex)가 찍어내는 밋밋한 모바일 UI(Mobile AI Slop)를
스프링 물리 · 햅틱 · 제스처가 살아 있는 화면으로 바꾸는 **모바일 UX 하네스**입니다. Flutter는 모션 49종·키트 8종 전부, React Native(Expo)도 모션 49종·키트 8종을 모두 지원합니다.

<p align="center"><img src="docs/demo.webp" alt="만들고 싶은 앱을 글로 적으면 앱 화면과 코드가 나오는 화면" width="800"></p>

<p align="center"><sub>1/3 만들고 싶은 앱을 글로 적기 → 2/3 움직이는 앱 화면 확인 → 3/3 코드 받아 내 앱에 넣기</sub></p>

- **라이브 데모:** https://tactile-ui-gules.vercel.app — 모션 쇼케이스 · [AI App Director](https://tactile-ui-gules.vercel.app/director) · [CLI 문서](https://tactile-ui-gules.vercel.app/docs)
- **분야별 예시 앱:** [체험](https://tactile-ui-gules.vercel.app/explore) — 분야마다 그 분야 앱의 손짓(밀기 · 끌기 · 꾹 누르기 · 두 손가락)을 넣은 첫 화면. 폰에서 「홈 화면에 추가」하면 주소창 없이 앱처럼 열립니다.
- **폰에서 만져 보기:** CLI가 만드는 Flutter · React Native 앱 뼈대를 웹으로 빌드한 모음 — [Flutter](https://yunhupark.github.io/tactile-ui/flutter/) · [React Native](https://yunhupark.github.io/tactile-ui/rn/)
- **npm:** [`tactile-ui`](https://www.npmjs.com/package/tactile-ui) — `npx tactile-ui init`

## v1.0에 들어 있는 것

| 경로 | 내용 |
| :--- | :--- |
| `packages/skills/MOBILE_ANTI_SLOP.md` | 에이전트가 항상 지키는 5대 규칙 + SDK 버전 가드레일 |
| `packages/skills/commands/` | `/tactile-audit`, `/tactile-polish`, `/tactile-flow`, `/tactile-scaffold` 스킬 |
| `packages/skills/templates/flutter/` | 모션 49종 + 스타터 키트 8종(Fintech & Wallet · Security & Onboarding · Social & Discovery · Delivery & Live Status · Local Commerce & Market · Health & Habit Tracker · Media & Editorial Reader · AI Assistant Workspace) (서드파티 패키지 0개, Flutter 3.50.2에서 `flutter analyze` 경고 0) |
| `packages/skills/templates/react-native/` · `packages/skills/react-native/` | React Native(Expo) 템플릿 49종 전부와 RN용 규칙·`/tactile-audit`·`/tactile-polish`·`/tactile-flow`·`/tactile-scaffold`. 36종은 `expo-haptics`만, 스크롤·제스처·화면 전환이 UI 스레드에서 돌아야 하는 템플릿(Collapsing Header · Hero Card · Pinch Zoom 등)은 Expo 기본 포함인 Reanimated·Gesture Handler까지 사용 (Expo SDK 54 버전으로 `tsc --strict`·Jest 검증) |
| `registry.json` / `registry.schema.json` | 모션 메타데이터와 기여 규격 (`motionId · category · physics · hapticPattern · codePath`) |
| `apps/web` | Next.js 3단 인터랙티브 쇼케이스 (스테이지 · X-Ray · 0.2x 슬로우 · QR 프리뷰 · 코드 바인딩) + 분야별 예시 앱(`/explore`) |
| `packages/rn-gallery` · `packages/gallery-site` | 분야별 첫 화면을 Flutter 웹 · Expo 웹으로 묶은 「폰에서 만져 보기」 모음 (GitHub Pages) |

## 모션 49종

Rolling Counter · Slide to Act · Snapping Bottom Sheet · Collapsing Sliver Header · Hero Card · Swipeable Action Row · Morphing Action Button · Spring Toggle · Rubber-band Pull-to-Refresh · Tactile Keypad · Haptic Slider & Stepper · Scrubbing Chart · Confetti Burst · Physics Card Deck · Long-Press Context Menu · Floating Pill · Magnetic FAB · Skeleton Shimmer · Container Transform · Sticky Tab Sync · Pinch-to-Zoom · Scrollytelling Bento Grid · Parallax Card Stack · Stacked Card Sheet Modal · Reorder List · Undo Snackbar · Expandable Tile · Shake Field · Snap Carousel · Filter Chips · Wheel Picker · Double Tap Like · Coach Mark · Onboarding Intro · Gooey Segmented Control · Fan Card Stack · Progress Ring · Live Tracker · Step Wizard · Flip Card · Streaming Text · Live Value Flash · Breathing Circle · Floating Hearts · Mini Player · Drag Map Pin · Scan Frame · Hold to Compare · Page Turn

## 웹 쇼케이스 실행

```bash
cd apps/web
npm install
npm run dev        # http://localhost:3000
```

`predev`/`prebuild` 단계에서 `packages/skills` 의 템플릿과 문서가 `apps/web/lib/generated` 로 동기화됩니다.

## CLI — `npx tactile-ui` (Node 22.12+)

Flutter 또는 React Native 프로젝트 루트에서 실행합니다. `pubspec.yaml`이면 Flutter, `package.json`에 `react-native`가 있으면 React Native로 자동 감지하고, `--framework flutter|react-native`로 정할 수도 있습니다.

| 명령 | 하는 일 |
|---|---|
| `init` | `.tactile/`에 헌법·명령·템플릿을 넣고, 감지한 에이전트(Claude Code / Cursor / Codex)에 스킬을 연결 |
| `add <id...>` | 모션·키트를 복사 — Flutter `lib/tactile/`, React Native `components/tactile/` (예: `add fintech-wallet`, `add slide-to-act`) |
| `scaffold --spec app-spec.json` | AI Director 스펙으로 App Shell과 필요한 모션을 생성 (Flutter `lib/tactile/app_shell.dart` · React Native `components/tactile/AppShell.tsx`) |
| `list` | 쓸 수 있는 모션·키트 목록 (`RN` 표시 = React Native 템플릿 있음) |

`pubspec.yaml`에 `material_ui`가 없으면(Flutter 3.24–3.46) import를 `package:flutter/material.dart`로 자동으로 바꿉니다. `--dry-run`으로 미리 볼 수 있습니다.

## AI App Director (`/director`)

아이디어·PRD 마크다운·Google Stitch HTML·Figma(앱 화면) 스크린샷을 넣으면 UX 페르소나(Crisp / Bouncy / Fluid)를 진단하고, 탭 구성과 모션이 들어간 앱 뼈대를 폰 프리뷰로 보여 줍니다.

- 엔진: 키 없이 쓰는 로컬 규칙(기본) 또는 BYOK Gemini / OpenAI. 키는 브라우저 localStorage에만 두고 각 사 API로 직접 보냅니다.
- 스크린샷은 붙여넣기·끌어 놓기·파일 선택으로 넣습니다. 브라우저 안에서 줄여 처리하며, 로컬 진단은 화면의 브랜드 색만 읽고 BYOK 비전 모델은 탭·문구·색까지 읽습니다. 이미지는 고른 AI 사업자 API 말고는 어디에도 보내지 않습니다.
- LLM은 `app-spec.json`만 만들고, Flutter(Dart)·React Native(TSX) 코드는 CLI와 같은 생성기(`packages/cli/src/scaffold.ts`)가 결정적으로 씁니다. 그래서 생성 코드는 항상 `flutter analyze`·`tsc --strict`를 통과합니다(CI 하네스에서 렌더 테스트까지 검사).
- 밀어서 지우기·당겨서 새로고침·길게 눌러 메뉴 등 기법 44종을 누르면 폰 프리뷰와 생성 코드에 함께 들어갑니다(스펙의 `motions`).
- 받은 스펙은 `npx tactile-ui scaffold --spec app-spec.json` 또는 에이전트의 `/tactile-scaffold`로 프로젝트에 넣습니다.

## 테스트

| 대상 | 명령 |
|---|---|
| CLI | `npm --prefix packages/cli test` |
| 웹 | `npm --prefix apps/web run lint` · `run build` |
| Flutter 템플릿 | `cd packages/flutter-harness` → `node prepare.mjs` → `flutter test` |
| React Native 템플릿 | `cd packages/rn-harness` → `npm ci` → `node prepare.mjs` → `npm run typecheck` · `npm test` |

`packages/flutter-harness`와 `packages/rn-harness`는 템플릿을 사용자와 똑같이 CLI로 설치한 뒤 각각 `flutter analyze`·위젯 테스트, `tsc --strict`·Jest를 돌립니다. PR과 `main` 푸시마다 GitHub Actions가 네 가지를 모두 실행합니다.

### 폰에서 만져 보기 모음 (`.github/workflows/gallery.yml`)

두 하네스가 만든 분야별 첫 화면을 웹으로 빌드해 한 사이트로 묶습니다. `main`에 푸시하면 GitHub Pages(`/tactile-ui/flutter/` · `/tactile-ui/rn/`)에 올라갑니다.

| 대상 | 명령 |
|---|---|
| Flutter 웹 | `cd packages/flutter-harness` → `node prepare.mjs` → `flutter build web -t lib/gallery.dart --base-href /tactile-ui/flutter/` |
| React Native 웹 | `cd packages/rn-harness` → `npm ci` → `node prepare.mjs`, 이어서 `cd ../rn-gallery` → `npm ci` → `node prepare.mjs` → `npx expo export --platform web` |

## 기여하기

새 모션 추가 방법과 체크리스트는 [CONTRIBUTING.md](CONTRIBUTING.md)에 있습니다.

## 로드맵

- **Phase 2 (완료):** CLI `init/add/scaffold/list`, BYOK AI App Director
- **Phase 3 (완료):** 모션 49종 · 스타터 키트 8종, `registry.json` 기반 커뮤니티 PR
- **완료:** React Native(Expo) 템플릿 — 모션 49종 · 키트 8종
- **다음:** SwiftUI 템플릿
