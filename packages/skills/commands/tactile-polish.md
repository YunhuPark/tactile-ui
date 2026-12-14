---
name: tactile-polish
description: Refactor a plain Flutter screen into a tactile one (spring physics, snapping sheets, rolling counters, slide-to-act, hero transitions, synced haptics, skeleton loading) using the zero-dependency Tactile templates. Use when the user runs /tactile-polish or asks to make a screen feel like Toss/Apple.
argument-hint: "[파일 경로] [--persona crisp|bouncy|fluid]"
---

# /tactile-polish — 손맛 리팩토링 (Before → After)

대상: `$ARGUMENTS`. 페르소나 기본값은 `crisp` (stiffness 320 / damping 30).

## 원칙

- **동작(비즈니스 로직)은 바꾸지 않는다.** 콜백·상태·API 호출 순서는 그대로 두고 표현층만 교체한다.
- **외부 패키지를 추가하지 않는다.** 필요한 부품은 `templates/flutter/` 단일 파일을 프로젝트의 `lib/tactile/` 로 복사해 import 한다(이미 있으면 재사용).
- `MOBILE_ANTI_SLOP.md` 의 SDK 가드레일을 지킨다(Deprecated API 금지).

## 절차

1. `/tactile-audit` 체크리스트(`commands/tactile-audit.md`)로 먼저 진단한다. 결과 표를 사용자에게 짧게 보여준다.
2. 감점 항목마다 아래 처방표로 교체한다.

| 감점 | 교체 | 템플릿 |
| :-- | :-- | :-- |
| R1 숫자 즉시 교체 | `RollingCounter(value: x, style: ...)` | `rolling_counter.dart` |
| R2 뻣뻣한 시트 | `SnappingSheet(detents: [0.3, 0.6, 0.9], child: ...)` | `snapping_sheet.dart` |
| T3 확인 다이얼로그 결제 | `SlideToAct(label: '밀어서 송금', onCompleted: 기존콜백)` | `slide_to_act.dart` |
| T1 하드 라우트 | 카드/상세 양쪽에 같은 tag 의 `Hero` + `TactilePageRoute` | `hero_card.dart` |
| T2 고정 헤더 | `CustomScrollView` + `CollapsingSliverHeader` | `collapsing_sliver_header.dart` |
| R3 햅틱 누락 | 규칙 3 표에 맞는 `HapticFeedback.*` 를 콜백 첫 줄(눌림) 또는 성공 분기(완료)에 1회 | — |
| R4a 선형 이징 | `Curves.easeOutCubic` 또는 페르소나 `SpringDescription` | — |
| R5 스피너 | 콘텐츠 모양의 `Skeleton` (같은 높이·라운드) | `collapsing_sliver_header.dart` 내 `Skeleton` 참고 |
| D1 Deprecated | SDK 가드레일 표대로 치환 | — |

3. 수정 후 `flutter analyze <파일>` 을 실행한다. 경고가 0이 될 때까지 고친다. Flutter SDK가 없으면 실행하지 못했다고 명시한다.
4. 다시 audit 해서 점수 변화를 보여준다.

## 출력 형식

```
## Tactile Polish — lib/screens/home_screen.dart
Before 55 (Stiff) → After 95 (Tactile)

변경 요약
- 잔액 Text → RollingCounter (lib/tactile/rolling_counter.dart 추가)
- 송금 확인 다이얼로그 → SlideToAct, 완료 시 heavyImpact
- ...

복사한 템플릿: lib/tactile/rolling_counter.dart, lib/tactile/slide_to_act.dart
flutter analyze: No issues found
```

그다음 변경된 핵심 부분만 Before/After 코드 블록으로 1–2개 보여준다(파일 전체 덤프 금지).
