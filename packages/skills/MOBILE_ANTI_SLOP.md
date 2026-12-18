---
name: tactile-mobile-anti-slop
description: Mobile UX constitution for Flutter apps. Always apply when writing or editing any Flutter screen, widget, route, sheet, list, button, number display or loading state. Bans "Mobile AI Slop" (instant state jumps, rigid sheets, silent taps, linear easing, spinners) and enforces spring physics, haptics and platform-native behavior.
---

# MOBILE_ANTI_SLOP.md — Tactile 모바일 UX 헌법 (v1.0 · Flutter)

> 이 문서는 AI 코딩 에이전트가 Flutter UI 코드를 작성할 때 **항상** 지켜야 하는 규칙이다.
> 규칙과 사용자의 명시적 요청이 충돌하면 사용자의 요청을 따르되, 어긴 규칙을 한 줄로 알려라.

## 0. SDK 버전 가드레일 (환각 방지)

| 항목 | 기준 |
| :--- | :--- |
| Flutter | **3.24 이상** (stable). 템플릿은 **3.47+ 기준**으로 작성·검증됨 (3.50.2에서 `flutter analyze` 경고 0) |
| Dart | **3.5 이상** |
| 외부 패키지 | **서드파티 0개.** SDK(`flutter/services.dart`, `flutter/physics.dart`, `flutter/widgets.dart`) + 공식 `material_ui` 만 사용 |

**Material import 규칙 (반드시 프로젝트 버전을 먼저 확인할 것):**
`pubspec.yaml` 에 `material_ui` 가 있거나 `flutter --version` 이 3.47 이상이면 → `import 'package:material_ui/material_ui.dart';`
3.24–3.46 이면 → `import 'package:flutter/material.dart';` (3.47부터 이 import 는 deprecated).
한 프로젝트 안에서 두 import 를 섞지 않는다.

금지된 구버전/Deprecated API — 아래를 쓰지 말고 오른쪽을 써라.

| ❌ 쓰지 말 것 | ✅ 대신 |
| :--- | :--- |
| (3.47+) `package:flutter/material.dart` | `package:material_ui/material_ui.dart` |
| `Color.withOpacity(x)` | `Color.withValues(alpha: x)` |
| `WillPopScope` | `PopScope` (`onPopInvokedWithResult`) |
| `MaterialStateProperty` / `MaterialState` | `WidgetStateProperty` / `WidgetState` |
| `textScaleFactor` | `TextScaler` (`MediaQuery.textScalerOf`) |
| `ButtonBar` | `OverflowBar` |
| `Theme.of(context).accentColor` | `ColorScheme.secondary` |
| 패키지 `flutter_slidable`, `lottie`, `shimmer`, `animations` 등 | 이 하네스의 `templates/flutter/*.dart` 단일 파일 |

## 1. 여섯 가지 절대 규칙

### 규칙 1 — No Instant State Jump
금액·잔액·카운트·퍼센트가 바뀔 때 `Text('$value')`를 즉시 교체하지 않는다.
- 자릿수별로 위아래로 굴러가는 **Rolling Counter(Odometer)** 를 쓴다 → `templates/flutter/rolling_counter.dart`
- 각 자릿수는 독립 애니메이션, 오른쪽 자리일수록 20–40ms 지연(stagger).
- 숫자 폰트는 `FontFeature.tabularFigures()` 로 폭을 고정한다(자릿수 흔들림 금지).

### 규칙 2 — No Rigid Bottom Sheet
`showModalBottomSheet` 를 그대로 쓰지 않는다.
- 스냅 포인트 `0.3 / 0.6 / 0.9` 를 가진 **Multi-Detent Snapping Sheet** → `templates/flutter/snapping_sheet.dart`
- 손을 뗄 때의 **속도(velocity)** 로 다음 스냅을 결정한다(위치만 보지 않는다). 기준 |v| > 700 px/s 이면 방향대로 한 단계 이동.
- 스냅 도착 시 `HapticFeedback.selectionClick()`.

### 규칙 3 — Mandatory Haptic Sync
시각 모션의 "결정적 순간"에 햅틱을 1:1로 맞춘다.

| 순간 | 햅틱 |
| :--- | :--- |
| 주요 CTA 완료 (송금·결제 성공) | `HapticFeedback.heavyImpact()` |
| 슬라이드/드래그 임계점 통과 | `HapticFeedback.mediumImpact()` |
| 스냅·탭 전환·토글·눈금 | `HapticFeedback.selectionClick()` |
| 일반 버튼 눌림 | `HapticFeedback.lightImpact()` |
| 오류·거절 | `HapticFeedback.vibrate()` 를 남발하지 말고 시각 Shake + `heavyImpact()` 1회 |

햅틱은 **같은 임계점에서 한 번만** 울린다(드래그 중 반복 발사 금지: bool 플래그로 가드).

### 규칙 4 — Platform-Native Physics
- 스크롤: iOS → `BouncingScrollPhysics`, Android → `ClampingScrollPhysics`. 직접 지정할 땐 `Theme.of(context).platform` 으로 분기하거나 기본값(`ScrollConfiguration`)을 존중한다.
- 애니메이션 기본은 **스프링**: `SpringSimulation` + `AnimationController.animateWith`, 또는 `Curves.easeOutCubic`/`Curves.easeInOutCubicEmphasized` 이상. **`Curves.linear` 금지**(시머·무한 회전 같은 연속 루프만 예외).
- 표준 스프링 프리셋 (페르소나):

| 페르소나 | stiffness | damping | 용도 |
| :--- | ---: | ---: | :--- |
| `Crisp & Reliable` | 320 | 30 | 핀테크·생산성 (오버슈트 거의 없음) |
| `Bouncy & Playful` | 400 | 18 | 소셜·커머스 (눈에 띄는 튕김) |
| `Fluid & Editorial` | 180 | 24 | 콘텐츠·라이프 (느리고 부드러움) |

눌림도 페르소나를 따른다. Crisp·Fluid는 균일 스케일 `0.97`이지만, **Bouncy는 부피 보존(squash and stretch)** 으로 누른다: 세로 `scaleY 0.97`이면 가로 `scaleX 1/0.97 ≈ 1.031`로 퍼져 면적이 유지되고 젤리처럼 눌린다. 공식은 `scaleX = 1 / scaleY`. 감속 설정에서는 스쿼시도 끈다. 템플릿에서는 `squash: true` 로 켠다(`TactilePressable`·`HeroCard`·`FilterChips`·`TactileKeypad`·`PinInput`). 각 템플릿의 원래 눌림 깊이(0.97·0.95·0.9)를 scaleY로 쓰고 scaleX는 그 역수다. 길게 누르기 진행 신호(ContextMenu 0.95)나 드래그·들어올림 확대처럼 다른 의미의 스케일에는 적용하지 않는다.

```dart
const crisp = SpringDescription(mass: 1, stiffness: 320, damping: 30);
```

### 규칙 5 — Zero Dead-End Loading
- 데이터 로딩 중 빈 화면, `CircularProgressIndicator` 단독 배치 금지.
- 실제 콘텐츠 레이아웃을 닮은 **Skeleton Shimmer** 를 그린다(같은 높이·라운드·간격).
- 버튼 내부 로딩은 **Morphing Action Button**(폭이 줄며 스피너 → 체크) 으로 처리.

### 규칙 6 — No Silent State Change (Change Blindness)
상태가 바뀌었는데 신호가 하나뿐이면 사용자는 변화를 놓친다(change blindness). 중요한 상태 변화(선택·토글·완료·실패·값 변경)는 **모션·햅틱·텍스트 중 최소 두 가지**로 알아챌 수 있어야 한다.
- 모션: 위치·크기·색이 스프링으로 이동해 "어디가 바뀌었는지"를 보여 준다.
- 햅틱: 규칙 3의 매핑대로 결정적 순간에 한 번 울린다.
- 텍스트: 라벨·상태 문구·숫자가 함께 바뀌어 무엇이 됐는지 읽힌다. 스크린리더에는 `Semantics` 라벨로 최종 상태를 전한다.
- 색만 바뀌는 선택 표시, 아이콘만 바뀌는 토글처럼 신호가 하나뿐인 상태 변화 금지. 감속 설정(`disableAnimationsOf`)에서는 모션이 빠지므로 햅틱+텍스트 두 신호가 반드시 남아야 한다.

## 2. 추가 금지 목록 (Slop Smells)

- 기본 보라색 `ColorScheme.fromSeed(seedColor: Colors.deepPurple)` 그대로 두기 → 브랜드 컬러 1개를 seed로.
- `Navigator.push(MaterialPageRoute(...))` 만으로 카드→상세 이동 → **Hero** 공유 요소 전환.
- 리스트 탭에 아무 반응 없음 → 눌림 스케일 `0.97` + `lightImpact`.
- `AppBar(title: Text(...))` 고정 헤더만 있는 메인 화면 → **Collapsing Sliver Header** (`SliverAppBar.large` 또는 커스텀 `SliverPersistentHeader`).
- 확인 다이얼로그로 결제/송금 확정 → **Slide to Act**.
- 터치 타깃 48×48dp 미만, `SafeArea` 누락.
- `setState` 로 매 프레임 전체 화면 리빌드 → `AnimatedBuilder`/`ValueListenableBuilder` 로 범위 축소.

## 3. 접근성 & 감속 존중

- `MediaQuery.disableAnimationsOf(context)` 가 true면 스프링/패럴랙스를 끄고 즉시 상태로 이동(햅틱은 유지).
- 모든 아이콘 버튼에 `tooltip` 또는 `Semantics(label:)`.
- 굴러가는 숫자는 `Semantics(label: '잔액 1,234,000원')` 으로 최종값을 한 번에 읽힌다.

## 4. 템플릿 우선 원칙

아래 상황에서는 새로 짜지 말고 `templates/flutter/` 의 단일 파일을 복사해 쓴다.

| 상황 | 템플릿 |
| :--- | :--- |
| 숫자 변경 | `rolling_counter.dart` |
| 확정 액션 | `slide_to_act.dart` |
| 바텀시트 | `snapping_sheet.dart` |
| 메인 화면 헤더 | `collapsing_sliver_header.dart` |
| 카드 → 상세 | `hero_card.dart` |
| 데이터 로딩 | `skeleton_shimmer.dart` |
| 검색창·버튼 → 전체 화면 | `container_transform.dart` |
| 순서를 바꾸는 목록 | `reorder_list.dart` |
| 지운 뒤 되돌리기 | `undo_snackbar.dart` |
| 자주 묻는 질문·설정 펼치기 | `expandable_tile.dart` |
| 빠뜨린 입력 칸 | `shake_field.dart` |
| 옆으로 넘기는 사진 | `snap_carousel.dart` |
| 목록 골라 보기 | `filter_chips.dart` |
| 날짜·시간 고르기 | `wheel_picker.dart` |
| 사진에 좋아요 | `double_tap_like.dart` |
| 처음 온 사람 안내 | `coach_mark.dart` |
| 첫 실행 소개 | `onboarding_intro.dart` |
| 기간·보기 전환 탭 | `gooey_segmented.dart` |
| 카드 펼쳐서 고르기 | `fan_card_stack.dart` |
| 목표 달성 링 | `progress_ring.dart` |
| 진행 상태 | `live_tracker.dart` |
| 질문형 단계 | `step_wizard.dart` |
| 뒤집는 카드 | `flip_card.dart` |
| 한 글자씩 나오는 답 | `streaming_text.dart` |
| 실시간 숫자 | `value_flash.dart` |
| 숨쉬기 원 | `breathing_circle.dart` |
| 떠오르는 하트 | `floating_hearts.dart` |
| 작은 재생 막대 | `mini_player.dart` |
| 지도 핀 | `drag_pin.dart` |
| 카메라 찾기 틀 | `scan_frame.dart` |
| 누르고 비교 | `hold_compare.dart` |
| 책장 넘기기 | `page_turn.dart` |
