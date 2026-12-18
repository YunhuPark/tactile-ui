---
name: tactile-audit
description: Scan a Flutter screen file for Mobile AI Slop (rigid transitions, missing haptics, instant number jumps, spinners, linear easing, deprecated APIs) and print a scored UX report. Use when the user runs /tactile-audit or asks to review a screen's feel, motion or haptics.
argument-hint: "[파일 경로]"
---

# /tactile-audit — 화면 UX 진단

대상: `$ARGUMENTS` (없으면 사용자가 열어 둔 파일, 그것도 없으면 `lib/` 아래 `*_screen.dart`/`*_page.dart` 전체).

**이 커맨드는 코드를 고치지 않는다.** 진단 리포트만 출력하고, 마지막 줄에 `/tactile-polish <파일>` 실행을 제안한다.

## 절차

1. `MOBILE_ANTI_SLOP.md` 를 먼저 읽는다(규칙 번호를 리포트에 인용한다).
2. 대상 파일을 끝까지 읽는다. 위젯 트리 구조, 라우팅, 상태 변경 지점, 사용자 입력 콜백(`onTap`, `onPressed`, `onChanged`, `onDragEnd`)을 목록으로 뽑는다.
3. 아래 체크리스트로 검사한다. 각 항목은 **증거(파일:줄)** 가 있을 때만 감점한다. 추측으로 감점하지 않는다.

| ID | 검사 | 탐지 신호 (grep 힌트) | 감점 |
| :-- | :-- | :-- | --: |
| R1 | 숫자 즉시 교체 | 금액/카운트 변수를 `Text('$x')`, `Text(x.toString())` 로 표시 + `setState` 로 변경 | -15 |
| R2 | 뻣뻣한 바텀시트 | `showModalBottomSheet(` , `DraggableScrollableSheet` 에 `snap: true`/`snapSizes` 없음 | -15 |
| R3 | 햅틱 누락 | 결제·송금·삭제·토글 콜백 안에 `HapticFeedback.` 없음 | -15 |
| R4a | 선형 이징 | `Curves.linear` (연속 루프 제외) | -10 |
| R4b | 플랫폼 물리 무시 | 모든 플랫폼에 `BouncingScrollPhysics()` 고정 또는 `NeverScrollable` 남용 | -5 |
| R5 | 데드엔드 로딩 | `CircularProgressIndicator` 단독 `Center`, 빈 `Container()` 로딩 | -15 |
| R6 | 조용한 상태 변화 | 선택·토글·완료 상태가 색/아이콘 하나만 바뀌고 모션·햅틱·텍스트 중 두 가지 신호가 없음 | -10 |
| T1 | 하드 라우트 | 카드→상세 `Navigator.push(MaterialPageRoute` 에 `Hero` 없음 | -10 |
| T2 | 고정 헤더 | 메인 스크롤 화면에 `AppBar` + `ListView` (Sliver 없음) | -5 |
| T3 | 확인 다이얼로그 결제 | `showDialog` 로 송금/결제 확정 | -10 |
| D1 | Deprecated API | `withOpacity(`, `WillPopScope`, `MaterialStateProperty`, `textScaleFactor` | -5 (각) |
| D2 | 기본 보라 테마 | `Colors.deepPurple` seed | -5 |
| A1 | 감속 설정 무시 | 애니메이션이 있는데 `disableAnimationsOf` 처리 없음 | -5 |

4. 점수 = 100 − 감점 합(최저 0). 등급: 90+ `Tactile`, 70–89 `Decent`, 50–69 `Stiff`, <50 `Slop`.

## 출력 형식 (그대로 따를 것)

```
## Tactile Audit — lib/screens/home_screen.dart
점수: 55 / 100  (Stiff)

| # | 규칙 | 위치 | 문제 | 처방 (템플릿) |
|---|------|------|------|---------------|
| 1 | R1 | home_screen.dart:42 | 잔액이 Text로 즉시 교체됨 | RollingCounter (rolling_counter.dart) |
| 2 | R3 | home_screen.dart:88 | 송금 버튼 onPressed에 햅틱 없음 | heavyImpact() on success |

잘한 점: (있으면 1–2줄)
다음 단계: /tactile-polish lib/screens/home_screen.dart
```

문제가 없으면 표 대신 "감점 요인 없음"이라고 쓰고 점수 100을 준다.
