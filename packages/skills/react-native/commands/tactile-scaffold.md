---
name: tactile-scaffold
description: Generate a tactile React Native (Expo) App Shell (bottom tab bar + 2–4 screens wired with spring physics, haptics, hero cards, snapping sheet and slide-to-act) from a PRD, an idea or a Google Stitch HTML export. Use when the user runs /tactile-scaffold or asks to start a new app's initial screens.
argument-hint: "[도메인 또는 기획서 파일]"
---

# /tactile-scaffold — 초기 앱 뼈대 생성 (React Native)

입력: `$ARGUMENTS` — 도메인 한 줄(예: "중고거래"), 기획서 파일(`docs/PRD.md`), 또는 Stitch 에서 내보낸 HTML 파일.

**TSX 코드를 직접 쓰지 않는다.** 너의 일은 아래 형식의 **AppSpec JSON** 을 만드는 것뿐이다.
코드는 `npx tactile-ui scaffold` 가 검증된 생성기로 만든다(항상 타입 검사를 통과하는 코드).

## 절차

1. 입력을 읽는다. 파일이면 끝까지 읽고, Stitch HTML 이면 `<title>`, 하단 내비게이션 항목, 큰 제목, 버튼 문구, 가장 많이 쓰인 브랜드 색(`#RRGGBB`)을 뽑는다.
2. 페르소나를 하나 고른다.

| persona | 언제 | 스프링 |
| :-- | :-- | :-- |
| `crisp` | 금융·결제·생산성·업무 — 신뢰와 정확성 | 320 / 30 |
| `bouncy` | 소셜·커머스·커뮤니티·게임 — 재미와 반응성 | 400 / 18 |
| `fluid` | 콘텐츠·미디어·여행·건강·라이프 — 여유와 몰입 | 180 / 24 |

3. 탭을 2–4개 설계한다. 각 탭의 `kind` 는 넷 중 하나다.

| kind | 화면 |
| :-- | :-- |
| `dashboard` | 요약 수치(Rolling Counter) + 주요 액션 버튼(시트 + Slide to Act) + 목록(Hero 확장) |
| `feed` | 카드 목록(Hero 확장) |
| `action` | 선택 칩 + Slide to Act 로 확정 |
| `profile` | 설정·프로필 목록 |

4. `.tactile/app-spec.json` 에 저장한다.

```json
{
  "appName": "동네장터",
  "tagline": "이웃과 나누는 중고거래",
  "persona": "bouncy",
  "personaReason": "이웃 간 거래와 채팅이 핵심인 커머스·소셜 성격",
  "brandColor": "#FF6F0F",
  "look": "photo",
  "tabs": [
    {
      "label": "홈", "icon": "home", "kind": "dashboard",
      "title": "동네장터", "subtitle": "역삼동",
      "metricLabel": "이번 달 판매 금액", "metricValue": 128000, "metricSuffix": "원",
      "ctaLabel": "판매하기", "sectionLabel": "새로 올라온 물건",
      "items": ["아이폰 15 미개봉", "캠핑 의자 2개", "원목 책상"]
    },
    { "label": "채팅", "icon": "chat", "kind": "feed", "title": "채팅", "sectionLabel": "최근 대화", "items": ["김이웃", "박당근"] },
    { "label": "나의 장터", "icon": "person", "kind": "profile", "title": "나의 장터", "items": ["판매 내역", "구매 내역", "관심 목록"] }
  ],
  "motions": ["swipe-action-row", "rubber-band-refresh"]
}
```

- `icon`: `home search favorite person chat shopping wallet chart settings explore play calendar list notifications` 중 하나(RN 탭바에서는 이모지로 그린다 — 아이콘 폰트 의존성 0)
- `look`: 홈 모양. `card`(흰 카드 · 금융·예약·도구) · `photo`(큰 사진 · 여행·반려동물·쇼핑·미디어) · `bold`(진한 색 블록과 큰 숫자 · 스포츠·게임·운동·투자). 없으면 `card`
- 문자열은 짧게(라벨 8자, 제목 16자, 항목 28자 이내). 넘치면 생성기가 자른다.

- `motions`(선택): 더 넣을 기법. 앱에 실제로 필요한 것만 2–4개 고른다. 맞는 화면이 없는 기법은 생성기가 뺀다.

| id | 무엇 | 들어가는 화면 |
| :-- | :-- | :-- |
| `swipe-action-row` | 밀어서 지우기 | dashboard · feed 목록 |
| `context-menu` | 길게 눌러 메뉴 | dashboard · feed 목록 |
| `rubber-band-refresh` | 당겨서 새로고침 | dashboard · feed |
| `magnetic-fab` | 옮길 수 있는 둥근 추가 버튼 | feed (없으면 dashboard) |
| `scrubbing-chart` | 훑어보는 차트 | dashboard |
| `haptic-slider` | 눈금 있는 수량 슬라이더 | dashboard 시트 · action |
| `morphing-action-button` | 로딩·완료로 모양이 바뀌는 버튼 | dashboard · action |
| `confetti-burst` | 완료 축하 색종이 | dashboard · action |
| `floating-pill` | 완료를 알리는 떠 있는 알약 | dashboard · action |
| `spring-toggle` | 튕기는 스위치 | profile |
| `reorder-list` | 손잡이를 잡아 순서 바꾸기 | dashboard · feed 목록 |
| `undo-snackbar` | 지운 뒤 잠깐 뜨는 되돌리기(지울 방법이 없으면 `swipe-action-row` 도 함께 들어간다) | dashboard · feed 목록 |
| `expandable-tile` | 눌러서 펼치는 줄 | profile |
| `shake-field` | 비우면 흔들리며 알려 주는 입력 칸 | dashboard 시트 · action |
| `snap-carousel` | 옆으로 넘기는 사진 | feed (없으면 dashboard) |
| `filter-chips` | 여러 개를 함께 켜는 필터 버튼 | feed (없으면 dashboard) |
| `wheel-picker` | 돌려서 고르는 날짜·시간 | action (없으면 dashboard 시트) |
| `fan-card-stack` | 부채꼴로 펼쳐서 고르는 카드 (선택 칩 자리를 대신함, 항목 2개 이상) | action (없으면 dashboard 시트) |
| `double-tap-like` | 사진을 두 번 눌러 좋아요 | feed (없으면 dashboard) |
| `gooey-segmented` | 탭바를 젤리처럼 늘어나는 선택 탭으로 바꿈(아이콘 대신 탭 이름) | 앱 전체 (탭바) |
| `coach-mark` | 탭마다 짚어 주는 첫 안내 말풍선 | 앱 전체 |
| `onboarding-intro` | 첫 실행 소개 화면 | 앱 전체 |
| `skeleton-shimmer` | 불러오는 동안 빛이 흐르는 자리 | dashboard · feed |
| `container-transform` | 검색창이 커지며 검색 화면이 됨 | feed (없으면 dashboard) |
| `swipe-card-deck` | 좌우로 넘기는 추천 카드 | feed (없으면 dashboard) |
| `parallax-card` | 스크롤하면 깊이가 생기는 사진 | feed (없으면 dashboard) |
| `scrollytelling-bento` | 스크롤하며 보는 앱 둘러보기 | dashboard (없으면 feed) |
| `pinch-zoom` | 벌려서 키우는 상세 사진 | 목록에서 연 상세 |
| `sticky-tab-sync` | 스크롤과 맞물리는 상세 탭 | 목록에서 연 상세 |
| `stacked-card-modal` | 뒤 화면이 물러나는 내 정보 수정 창 | profile |
| `tactile-keypad` | 비밀번호 잠금 화면 | 앱 전체 |

5. 실행한다.

```bash
npx tactile-ui scaffold --spec .tactile/app-spec.json
```

`components/tactile/AppShell.tsx` 와 구성 모션 템플릿 5개(CollapsingHeader · RollingCounter · HeroCard · SnappingSheet · SlideToAct), `motions` 로 고른 기법의 템플릿이 생성된다.
CLI 가 없는 패키지를 알려 주면 그대로 설치한다: `npx expo install expo-haptics react-native-reanimated react-native-gesture-handler`.

6. 진입 파일에 연결한다(기존 초기화 코드는 보존).
   - expo-router: `app/index.tsx` 를 `export default function Index() { return <TactileAppShell />; }` 로 바꾸고, 기존 `(tabs)` 레이아웃이 있으면 사용자에게 어느 쪽을 남길지 묻는다.
   - 그 밖: `App.tsx` 를 `export default function App() { return <TactileAppShell />; }` 로.
   - `react-native-safe-area-context` 가 이미 있으면 `const insets = useSafeAreaInsets();` 후 `<TactileAppShell topInset={insets.top} bottomInset={insets.bottom} />` 로 정확한 여백을 넘긴다(없으면 새로 추가하지 말고 기본값을 둔다).
7. `npx tsc --noEmit` 으로 확인한다.
8. 사용자에게 페르소나 선택 이유 한 줄, 탭 구성, 다음 단계(`/tactile-polish` 로 각 화면 다듬기, `/tactile-flow` 로 화면 연결)를 알려준다.

웹에서 시각적으로 먼저 보고 싶다면 Tactile 웹의 **AI App Director** 에서 같은 스펙을 만들고 `app-spec.json` 또는 `AppShell.tsx` 를 내려받을 수 있다.
