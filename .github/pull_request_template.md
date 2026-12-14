## 무엇을 바꿨나요

<!-- 예: pull-to-refresh 모션 추가 / slide-to-act 스크린리더 라벨 중복 수정 -->

## 새 모션 체크리스트 (해당할 때)

- [ ] `registry.json` 등록 (`node scripts/check-registry.mjs` 통과)
- [ ] Flutter 템플릿: 파일 하나 · 서드파티 없음 · `SpringDescription` · 햅틱 매핑 · `disableAnimationsOf` · 스크린리더 대체 수단
- [ ] `packages/flutter-harness/test/` 위젯 테스트 (정상 · 취소 · 접근성)
- [ ] 웹 데모 (`catalog.ts` · `screens.tsx` · `components/motions/`)

## 확인

- [ ] `flutter analyze` · `flutter test` (packages/flutter-harness)
- [ ] `npm --prefix apps/web run lint` · `run build`

## 영상 / GIF

<!-- 실기기나 시뮬레이터에서 찍은 동작 영상 -->
