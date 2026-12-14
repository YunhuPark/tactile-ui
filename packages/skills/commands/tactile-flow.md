---
name: tactile-flow
description: Connect two Flutter screens with a shared-element Hero expansion and an edge-swipe back gesture, with haptics on commit. Use when the user runs /tactile-flow or asks to make navigation between two screens seamless.
argument-hint: "[화면A 파일] [화면B 파일]"
---

# /tactile-flow — 화면 간 Hero 전환 + 스와이프 뒤로가기

입력: `$ARGUMENTS` = 출발 화면 A, 도착 화면 B.

## 절차

1. A에서 B로 가는 `Navigator.push` / `context.go` 호출 지점을 찾는다. 없으면 A의 리스트 아이템/카드의 `onTap` 을 진입점으로 제안하고 사용자에게 확인한다.
2. **공유 요소 선정:** A의 카드에서 B의 헤더와 시각적으로 같은 요소(이미지, 아이콘, 금액, 카드 배경)를 1–2개 고른다. tag 는 `'<도메인>-<id>-<역할>'` 형식(예: `'tx-${tx.id}-card'`)으로 데이터 id 를 포함해 유일하게 만든다.
3. 양쪽에 같은 tag 로 `Hero` 를 감싼다. 텍스트가 포함된 Hero 는 `Material(type: MaterialType.transparency)` 로 감싸 전환 중 밑줄/폰트 깨짐을 막는다.
4. 라우트를 `templates/flutter/hero_card.dart` 의 `TactilePageRoute` 로 교체한다.
   - 전환 시간 420ms / 복귀 320ms, `Curves.easeOutCubic` 계열
   - iOS 는 `CupertinoPageTransitionsBuilder` 가 엣지 스와이프 뒤로가기를 제공하므로 유지, Android 는 `PopScope` 와 예측형 뒤로가기(`PredictiveBackPageTransitionsBuilder`)를 존중
5. 진입 탭에서 `HapticFeedback.lightImpact()`, B에서 스와이프 뒤로가기 커밋 시 별도 햅틱은 넣지 않는다(OS가 처리).
6. `flutter analyze` 로 두 파일을 검증한다.

## 금지

- Hero 안에서 `Scaffold`, `ListView` 같은 큰 트리를 날리지 않는다(카드 표면 + 썸네일 수준).
- 같은 화면에 같은 tag 중복 금지(리스트에서 id 누락이 흔한 원인).
