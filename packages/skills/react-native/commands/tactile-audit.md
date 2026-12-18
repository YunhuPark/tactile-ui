---
name: tactile-audit
description: Scan a React Native screen file for Mobile AI Slop (instant number jumps, rigid sheets, missing haptics, spinners, linear easing, Alert-confirmed payments) and print a scored UX report. Use when the user runs /tactile-audit or asks to review a screen's feel, motion or haptics.
argument-hint: "[파일 경로]"
---

# /tactile-audit — 화면 UX 진단 (React Native)

대상: `$ARGUMENTS` (없으면 사용자가 열어 둔 파일, 그것도 없으면 `app/`·`src/screens/` 아래 화면 파일 전체).

**이 커맨드는 코드를 고치지 않는다.** 진단 리포트만 출력하고, 마지막 줄에 `/tactile-polish <파일>` 실행을 제안한다.

## 절차

1. `MOBILE_ANTI_SLOP.md` 를 먼저 읽는다(규칙 번호를 리포트에 인용한다).
2. 대상 파일을 끝까지 읽는다. 컴포넌트 구조, 내비게이션, 상태 변경 지점, 사용자 입력 콜백(`onPress`, `onValueChange`, `onPanResponderRelease`)을 목록으로 뽑는다.
3. 아래 체크리스트로 검사한다. 각 항목은 **증거(파일:줄)** 가 있을 때만 감점한다. 추측으로 감점하지 않는다.

| ID | 검사 | 탐지 신호 (grep 힌트) | 감점 |
| :-- | :-- | :-- | --: |
| R1 | 숫자 즉시 교체 | 금액/카운트 state 를 `<Text>{x}</Text>`, `toLocaleString()` 으로 바로 표시 | -15 |
| R2 | 뻣뻣한 바텀시트 | `<Modal animationType="slide"`, 스냅 없는 시트 | -15 |
| R3 | 햅틱 누락 | 결제·송금·삭제·토글 콜백 안에 `Haptics.` 없음 | -15 |
| R4a | 선형 이징 | `Easing.linear` (연속 루프 제외) | -10 |
| R4b | 플랫폼 물리 무시 | `bounces={false}` 고정, `overScrollMode="never"` 남용 (당김을 직접 처리하는 `RubberBandScrollView` 안은 제외) | -5 |
| R5 | 데드엔드 로딩 | `<ActivityIndicator` 단독 화면, 로딩 중 `return null` | -15 |
| R6 | 조용한 상태 변화 | 선택·토글·완료 상태가 색/아이콘 하나만 바뀌고 모션·햅틱·텍스트 중 두 가지 신호가 없음 | -10 |
| T3 | 확인창 결제 | `Alert.alert` 로 송금/결제 확정 | -10 |
| T4 | 기본 스위치 | 브랜드 화면의 RN 기본 `<Switch` | -5 |
| D1 | 구식 터치 | 새 코드의 `TouchableOpacity`/`TouchableHighlight`, `Vibration.vibrate` | -5 (각) |
| D3 | 허용 밖 의존성 | `@gorhom/bottom-sheet`, `lottie-react-native`, `moti` 등 새로 추가 | -5 (각) |
| D2 | JS 프레임 루프 | `setInterval`/`requestAnimationFrame` + `setState` 로 애니메이션 | -10 |
| A1 | 감속 설정 무시 | 애니메이션이 있는데 `isReduceMotionEnabled` 처리 없음 | -5 |
| A2 | 라벨 없는 아이콘 버튼 | 아이콘만 있는 `Pressable` 에 `accessibilityLabel` 없음 | -5 |

4. 점수 = 100 − 감점 합(최저 0). 등급: 90+ `Tactile`, 70–89 `Decent`, 50–69 `Stiff`, <50 `Slop`.

## 출력 형식 (그대로 따를 것)

```
## Tactile Audit — app/(tabs)/index.tsx
점수: 55 / 100  (Stiff)

| # | 규칙 | 위치 | 문제 | 처방 (템플릿) |
|---|------|------|------|---------------|
| 1 | R1 | index.tsx:42 | 잔액이 Text로 즉시 교체됨 | RollingCounter (RollingCounter.tsx) |
| 2 | T3 | index.tsx:88 | 송금을 Alert.alert 로 확정 | SlideToAct (SlideToAct.tsx) |

잘한 점: (있으면 1–2줄)
다음 단계: /tactile-polish app/(tabs)/index.tsx
```

문제가 없으면 표 대신 "감점 요인 없음"이라고 쓰고 점수 100을 준다.
