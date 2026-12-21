import { test } from "node:test";
import assert from "node:assert/strict";
import { dartPath, ICON_PATHS } from "../dist/icons.js";
import { activeMotions, dartStr, filterGroups, generateAppShell, generateRNAppShell, ICON_NAMES, jsStr, motionTabs, normalizeSpec, SHELL_MOTION_IDS, switchItems, toggleItems } from "../dist/scaffold.js";

test("dartStr 는 $ ' \\ 개행을 이스케이프한다 (코드 주입 방지)", () => {
  assert.equal(dartStr("a$b"), "'a\\$b'");
  assert.equal(dartStr("it's"), "'it\\'s'");
  assert.equal(dartStr("a\\b"), "'a\\\\b'");
  assert.equal(dartStr("x\ny"), "'x\\ny'");
  assert.equal(dartStr("${evil()}"), "'\\${evil()}'");
});

test("normalizeSpec 은 LLM 출력을 허용 범위로 좁힌다", () => {
  const s = normalizeSpec({
    persona: "chaotic",
    brandColor: "red",
    tabs: [
      { kind: "hack", icon: "rocket", label: "아주아주아주긴라벨입니다", metricValue: "1e99", items: Array(20).fill("x") },
      { kind: "feed" },
      { kind: "profile" },
      { kind: "action" },
      { kind: "feed" },
    ],
  });
  assert.equal(s.persona, "crisp");
  assert.match(s.brandColor, /^#[0-9A-F]{6}$/);
  assert.equal(s.tabs.length, 4);
  assert.equal(s.tabs[0].kind, "dashboard");
  assert.ok(s.tabs[0].label.length <= 8);
  assert.ok(s.tabs[0].items.length <= 8);
  assert.ok(s.tabs[0].metricValue <= 999_999_999);
});

test("탭이 1개 이하면 기본 탭으로 채운다", () => {
  assert.equal(normalizeSpec({}).tabs.length, 3);
  const one = normalizeSpec({ tabs: [{ kind: "action", label: "송금" }] });
  assert.equal(one.tabs.length, 3);
  assert.equal(one.tabs[0].label, "송금");
});

test("사용하지 않는 템플릿은 import 하지 않는다 (unused_import 방지)", () => {
  const code = generateAppShell(normalizeSpec({ tabs: [{ kind: "feed" }, { kind: "profile" }] }));
  assert.doesNotMatch(code, /rolling_counter|slide_to_act|snapping_sheet/);
  const full = generateAppShell(normalizeSpec({ tabs: [{ kind: "dashboard" }, { kind: "action" }] }));
  assert.match(full, /import 'rolling_counter.dart';/);
  assert.match(full, /import 'snapping_sheet.dart';/);
});

test("Bouncy 페르소나는 부피 보존 눌림(squash), Crisp는 균일 눌림", () => {
  const bouncy = generateAppShell(normalizeSpec({ persona: "bouncy", tabs: [{ kind: "dashboard" }, { kind: "feed" }] }));
  assert.match(bouncy, /squash: true/);
  const crisp = generateAppShell(normalizeSpec({ persona: "crisp", tabs: [{ kind: "dashboard" }, { kind: "feed" }] }));
  assert.doesNotMatch(crisp, /squash: true/);
  const rnBouncy = generateRNAppShell(normalizeSpec({ persona: "bouncy", tabs: [{ kind: "dashboard" }, { kind: "feed" }] }));
  assert.match(rnBouncy, /scaleY: 0\.97.*scaleX: 1 \/ 0\.97/);
  const rnCrisp = generateRNAppShell(normalizeSpec({ persona: "crisp", tabs: [{ kind: "dashboard" }, { kind: "feed" }] }));
  assert.doesNotMatch(rnCrisp, /scaleY/);
  // 단순 눌림 템플릿(FilterChips·MorphingActionButton·OnboardingIntro)도 Bouncy에서만 squash가 켜진다.
  const tabs = [{ kind: "dashboard" }, { kind: "feed" }, { kind: "action" }];
  const motions = ["filter-chips", "morphing-action-button", "onboarding-intro"];
  const bouncyFull = generateAppShell(normalizeSpec({ persona: "bouncy", tabs, motions }));
  assert.match(bouncyFull, /FilterChips\([\s\S]*?squash: true/);
  const crispFull = generateAppShell(normalizeSpec({ persona: "crisp", tabs, motions }));
  assert.doesNotMatch(crispFull, /squash: true/);
  const rnBouncyFull = generateRNAppShell(normalizeSpec({ persona: "bouncy", tabs, motions }));
  assert.match(rnBouncyFull, /<FilterChips[^\n]*\bsquash\b/);
  assert.match(rnBouncyFull, /<MorphingActionButton[\s\S]*?\bsquash\b/);
  assert.match(rnBouncyFull, /<OnboardingIntro[\s\S]*?\bsquash\b/);
  const rnCrispFull = generateRNAppShell(normalizeSpec({ persona: "crisp", tabs, motions }));
  assert.doesNotMatch(rnCrispFull, /\bsquash\b/);
});

test("페르소나 스프링과 브랜드 컬러가 코드에 반영된다", () => {
  const code = generateAppShell(normalizeSpec({ persona: "bouncy", brandColor: "#12ab34", tabs: [{}, {}] }));
  assert.match(code, /stiffness: 400, damping: 18/);
  assert.match(code, /Color\(0xFF12AB34\)/);
});

test("jsStr 는 따옴표·역슬래시·개행·줄 구분자를 이스케이프한다 (코드 주입 방지)", () => {
  assert.equal(jsStr('a"b'), '"a\\"b"');
  assert.equal(jsStr("x\ny"), '"x\\ny"');
  assert.equal(jsStr("a\u2028b"), '"a\\u2028b"');
  assert.equal(jsStr("${evil()}"), '"${evil()}"', "템플릿 리터럴이 아니라 그대로 안전");
});

test("RN: 쓰지 않는 템플릿은 import 하지 않고, 사용자 문자열은 JSX 표현식으로만 들어간다", () => {
  const feed = generateRNAppShell(normalizeSpec({ tabs: [{ kind: "feed" }, { kind: "profile" }] }));
  assert.doesNotMatch(feed, /RollingCounter|SlideToAct|SnappingSheet|Modal, /);
  const full = generateRNAppShell(normalizeSpec({ tabs: [{ kind: "dashboard" }, { kind: "action" }] }));
  assert.match(full, /from "\.\/RollingCounter"/);
  assert.match(full, /from "\.\/SnappingSheet"/);
  const evil = generateRNAppShell(normalizeSpec({ appName: "x</Text>{alert(1)}", tabs: [{ kind: "feed", title: '"}<b/>{"', items: ["</View>"] }, {}] }));
  assert.match(evil, /title=\{"\\"\}<b\/>\{\\""\}/);
  assert.match(evil, /title: "<\/View>"/, "항목은 데이터 배열의 문자열 리터럴로만 들어간다");
  assert.match(evil, /const APP_NAME = "x<\/Text>\{alert\(1\)\}";/);
});

test("홈 숫자는 크기에 맞게 늘어난다 (예약 3건이 1,003건이 되지 않게)", () => {
  const spec = (metricValue) =>
    normalizeSpec({
      appName: "예약",
      persona: "crisp",
      tabs: [
        { label: "홈", kind: "dashboard", metricLabel: "이번 달", metricValue },
        { label: "나", kind: "profile" },
      ],
    });
  assert.match(generateAppShell(spec(3)), /_value \+= 1\)/);
  assert.match(generateRNAppShell(spec(3)), /v \+ 1\)/);
  assert.match(generateAppShell(spec(1284500)), /_value \+= 1000\)/);
  assert.match(generateRNAppShell(spec(1284500)), /v \+ 1000\)/);
});

test("고른 기법: 아는 것만 남기고, 놓을 화면이 없으면 코드에 넣지 않는다", () => {
  const tabs = [{ kind: "feed" }, { kind: "profile", items: ["계정", "알림 설정"] }];
  assert.deepEqual(normalizeSpec({ tabs }).motions, []);
  assert.deepEqual(normalizeSpec({ tabs, motions: "swipe-action-row" }).motions, []);
  const s = normalizeSpec({ tabs, motions: ["<script>", "confetti-burst", "swipe-action-row", "swipe-action-row"] });
  assert.deepEqual(s.motions, ["swipe-action-row", "confetti-burst"]);
  assert.deepEqual(activeMotions(s), ["swipe-action-row"]);
  for (const code of [generateAppShell(s), generateRNAppShell(s)]) {
    assert.match(code, /SwipeActionRow/);
    assert.doesNotMatch(code, /[Cc]onfetti/);
  }
  assert.deepEqual(toggleItems(s.tabs[1]), [1]);
});

test("떠 있는 버튼은 목록 탭에, 목록 탭이 없으면 홈에 놓는다", () => {
  assert.deepEqual(motionTabs(normalizeSpec({ tabs: [{ kind: "dashboard" }, { kind: "feed" }] }), "magnetic-fab"), [1]);
  assert.deepEqual(motionTabs(normalizeSpec({ tabs: [{ kind: "dashboard" }, { kind: "profile" }] }), "magnetic-fab"), [0]);
});

test("기법을 하나씩 켜도 그 템플릿만 import 하고, 괄호 짝이 맞는다", () => {
  const tabs = [{ kind: "dashboard", metricSuffix: "원" }, { kind: "feed" }, { kind: "action" }, { kind: "profile" }];
  const balanced = (code) => {
    const bare = code.replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "").replace(/r?'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"/g, "");
    for (const [a, b] of ["()", "[]", "{}"]) assert.equal(bare.split(a).length, bare.split(b).length, `${a}${b}`);
  };
  for (const m of SHELL_MOTION_IDS) {
    const s = normalizeSpec({ tabs, motions: [m] });
    const dart = generateAppShell(s);
    assert.match(dart, new RegExp(`import '${m.replace(/-/g, "_")}\\.dart';`));
    balanced(dart);
    balanced(generateRNAppShell(s));
    // 되돌리기는 지울 방법이 있어야 해서 밀어서 지우기를 함께 넣는다.
    for (const other of SHELL_MOTION_IDS) if (!s.motions.includes(other)) assert.doesNotMatch(dart, new RegExp(`import '${other.replace(/-/g, "_")}`));
  }
});

test("되돌리기를 고르면 지우는 방법이 함께 들어간다", () => {
  const motions = (m) => normalizeSpec({ tabs: [{ kind: "dashboard" }, { kind: "feed" }], motions: m }).motions;
  assert.deepEqual(motions(["undo-snackbar"]).sort(), ["swipe-action-row", "undo-snackbar"]);
  assert.deepEqual(motions(["undo-snackbar", "context-menu"]).sort(), ["context-menu", "undo-snackbar"]);
});

test("넘기는 사진은 목록 탭에, 목록 탭이 없으면 홈에 놓는다", () => {
  assert.deepEqual(motionTabs(normalizeSpec({ tabs: [{ kind: "dashboard" }, { kind: "feed" }] }), "snap-carousel"), [1]);
  assert.deepEqual(motionTabs(normalizeSpec({ tabs: [{ kind: "dashboard" }, { kind: "profile" }] }), "snap-carousel"), [0]);
});

test("펼치는 줄과 스위치를 함께 켜면, 펼칠 줄이 적어도 하나는 남는다", () => {
  const { tabs } = normalizeSpec({ tabs: [{ kind: "feed" }, { kind: "profile", items: ["계정", "알림 설정"] }] });
  assert.deepEqual(switchItems(tabs[1], true), [1]);
  const all = normalizeSpec({ tabs: [{ kind: "feed" }, { kind: "profile", items: ["알림 설정", "자동 로그인"] }] }).tabs[1];
  assert.ok(switchItems(all, true).length < all.items.length);
});

test("앱 전체를 덮는 기법은 어느 탭에서든 켜진 것으로 본다", () => {
  const s = normalizeSpec({ tabs: [{ kind: "feed" }, { kind: "profile" }] });
  assert.deepEqual(motionTabs(s, "onboarding-intro"), [0, 1]);
  assert.deepEqual(motionTabs(s, "coach-mark"), [0, 1]);
});

test("돌려서 고르기는 실행 탭에, 실행 탭이 없으면 홈 시트에 놓는다", () => {
  assert.deepEqual(motionTabs(normalizeSpec({ tabs: [{ kind: "dashboard" }, { kind: "action" }] }), "wheel-picker"), [1]);
  assert.deepEqual(motionTabs(normalizeSpec({ tabs: [{ kind: "dashboard" }, { kind: "feed" }] }), "wheel-picker"), [0]);
});

test("필터 묶음은 항목을 빠짐없이 한 번씩 담고, 빈 묶음이 없다", () => {
  for (const items of [["가"], ["가", "나"], ["가", "나", "다", "라", "마"]]) {
    const groups = filterGroups({ items });
    assert.ok(groups.every((g) => g.items.length));
    assert.deepEqual(groups.flatMap((g) => g.items).sort(), items.map((_, i) => i));
  }
});

test("소개와 안내 글에 따옴표나 $ 가 있어도 코드가 깨지지 않는다", () => {
  const s = normalizeSpec({ appName: `엄마's "$앱"`, tabs: [{ kind: "feed", label: "$홈'" }, { kind: "profile" }], motions: ["coach-mark", "onboarding-intro"] });
  const dart = generateAppShell(s);
  assert.doesNotMatch(dart, /title: '[^'\n]*[^\\]\$/);
  assert.match(generateRNAppShell(s), /\\"\$앱\\"/);
});

test("빈칸 확인은 버튼이 처리하기 전에 한다", () => {
  const s = normalizeSpec({ tabs: [{ kind: "dashboard" }, { kind: "action" }], motions: ["shake-field"] });
  const dart = generateAppShell(s);
  const rn = generateRNAppShell(s);
  assert.equal(dart.split("_name.currentState!.validate()").length, 3);
  assert.equal(rn.split("name.current?.validate()").length, 3);
});

test("검색창·넘기는 카드·입체 사진은 목록 탭에, 둘러보기는 홈에, 카드형 창은 내 정보에 놓는다", () => {
  const s = normalizeSpec({ tabs: [{ kind: "dashboard" }, { kind: "feed" }, { kind: "profile" }] });
  for (const m of ["container-transform", "swipe-card-deck", "parallax-card"]) assert.deepEqual(motionTabs(s, m), [1], m);
  assert.deepEqual(motionTabs(s, "scrollytelling-bento"), [0]);
  assert.deepEqual(motionTabs(s, "stacked-card-modal"), [2]);
  assert.deepEqual(motionTabs(normalizeSpec({ tabs: [{ kind: "dashboard" }, { kind: "action" }] }), "stacked-card-modal"), []);
});

test("상세를 꾸미는 기법은 목록에서 연 상세에만 들어가고, 설정 상세는 그대로다", () => {
  const tabs = [{ kind: "feed" }, { kind: "profile" }];
  const both = normalizeSpec({ tabs, motions: ["pinch-zoom", "sticky-tab-sync"] });
  assert.match(generateAppShell(both), /class _ItemPage[\s\S]*class _DetailPage/);
  assert.match(generateRNAppShell(both), /<Detail [\s\S]*<ItemDetail /);
  // 설정 줄이 펼치는 칸이면 기본 상세를 쓰는 곳이 없다 → 남기지 않는다(unused_element 방지)
  const tiles = normalizeSpec({ tabs, motions: ["pinch-zoom", "expandable-tile"] });
  assert.doesNotMatch(generateAppShell(tiles), /_DetailPage/);
  assert.doesNotMatch(generateRNAppShell(tiles), /function Detail\(/);
});

test("소개 → 잠금 → 안내 차례로 열린다", () => {
  const s = normalizeSpec({ tabs: [{ kind: "feed" }, { kind: "profile" }], motions: ["onboarding-intro", "tactile-keypad", "coach-mark"] });
  assert.match(generateAppShell(s), /visible: _guide && !_intro && !_locked/);
  assert.match(generateRNAppShell(s), /visible=\{guide && !intro && !locked\}/);
  const dart = generateAppShell(s);
  assert.ok(dart.indexOf("if (_locked)") < dart.indexOf("if (_intro)"), "소개가 잠금 위에 그려진다");
});

test("끈적한 선택 탭은 탭바를 바꾸고, 안내 말풍선은 칸마다 짚는다", () => {
  const tabs = [
    { label: "홈", kind: "dashboard" },
    { label: "피드", kind: "feed" },
    { label: "나", kind: "profile" },
  ];
  const s = normalizeSpec({ tabs, motions: ["gooey-segmented", "coach-mark"] });
  assert.deepEqual(motionTabs(s, "gooey-segmented"), [0, 1, 2]);
  const dart = generateAppShell(s);
  assert.match(dart, /import 'gooey_segmented\.dart';/);
  assert.match(dart, /GooeySegmentedControl\(\n\s+labels: const \['홈', '피드', '나'\],\n\s+selected: _tab,/);
  assert.match(dart, /segmentKeys: _nav,/);
  assert.doesNotMatch(dart, /_BottomBar\(/);
  for (let i = 0; i < 3; i++) assert.equal(dart.split(`target: _nav[${i}]`).length, 2); // 칸마다 한 번씩 짚는다
  const rn = generateRNAppShell(s);
  assert.match(rn, /import \{ GooeySegmentedControl \} from "\.\/GooeySegmented";/);
  assert.match(rn, /<GooeySegmentedControl labels=\{TABS\.map\(\(t\) => t\.label\)\} selected=\{tab\} onChange=\{setTab\} color=\{BRAND\} spring=\{SPRING\} segmentRefs=\{nav\} \/>/);
  assert.doesNotMatch(rn, /styles\.tabItem\}/);
  for (let i = 0; i < 3; i++) assert.equal(rn.split(`target: nav[${i}]`).length, 2);
  // 고르지 않으면 기존 아이콘 탭바 그대로다.
  const plain = normalizeSpec({ tabs });
  assert.match(generateAppShell(plain), /_BottomBar\(/);
  assert.doesNotMatch(generateRNAppShell(plain), /GooeySegmentedControl/);
});

test("부채꼴 카드는 실행 화면 선택 칩을 대신하고, 실행 탭이 없으면 홈 시트에 놓인다", () => {
  const tabs = [
    { label: "홈", kind: "dashboard", items: ["가", "나", "다"] },
    { label: "실행", kind: "action", items: ["옵션 A", "옵션 B", "옵션 C"] },
  ];
  const s = normalizeSpec({ tabs, motions: ["fan-card-stack"] });
  assert.deepEqual(motionTabs(s, "fan-card-stack"), [1]);
  const dart = generateAppShell(s);
  assert.match(dart, /import 'fan_card_stack\.dart';/);
  assert.match(dart, /FanCardStack<_Item>\(/);
  assert.doesNotMatch(dart, /_Choice\(/);
  const rn = generateRNAppShell(s);
  assert.match(rn, /import \{ FanCardStack \} from "\.\/FanCardStack";/);
  assert.match(rn, /<FanCardStack/);
  assert.doesNotMatch(rn, /accessibilityRole="radio"/);
  // 실행 탭이 없으면 홈 시트에서 고른다.
  const home = normalizeSpec({ tabs: [tabs[0], { label: "피드", kind: "feed" }], motions: ["fan-card-stack"] });
  assert.deepEqual(motionTabs(home, "fan-card-stack"), [0]);
  assert.match(generateAppShell(home), /FanCardStack<_Item>\(/);
  assert.match(generateRNAppShell(home), /<FanCardStack/);
  // 항목이 한 개뿐이면 펼칠 수 없어 넣지 않는다.
  const one = normalizeSpec({ tabs: [{ label: "실행", kind: "action", items: ["하나"] }, { label: "나", kind: "profile" }], motions: ["fan-card-stack"] });
  assert.deepEqual(motionTabs(one, "fan-card-stack"), []);
  assert.doesNotMatch(generateAppShell(one), /FanCardStack/);
  // 고르지 않으면 기존 선택 칩 그대로다.
  assert.match(generateAppShell(normalizeSpec({ tabs })), /_Choice\(/);
});

test("모양(look): 큰 사진은 사진 카드와 줄 앞 사진, 진한 색은 색 블록과 큰 숫자", () => {
  const tabs = [{ kind: "dashboard" }, { kind: "feed" }, { kind: "profile" }];
  assert.equal(normalizeSpec({ tabs }).look, "card");
  assert.equal(normalizeSpec({ tabs, look: "neon" }).look, "card");
  const photo = normalizeSpec({ tabs, look: "photo", motions: ["scrubbing-chart"] });
  const dart = generateAppShell(photo);
  assert.match(dart, /const _thumbs = \[/);
  assert.match(dart, /EdgeInsets\.fromLTRB\(20, 96, 20, 20\)/);
  assert.match(dart, /Container\(\n\s+padding: const EdgeInsets\.all\(8\),/); // 차트는 흰 칸 안
  const rn = generateRNAppShell(photo);
  assert.match(rn, /const THUMBS: \[string, string\]\[\] = \[/);
  assert.match(rn, /styles\.heroCard/);
  const bold = normalizeSpec({ tabs, look: "bold" });
  assert.match(generateAppShell(bold), /fontSize: 40/);
  assert.doesNotMatch(generateAppShell(bold), /_thumbs/);
  assert.match(generateRNAppShell(bold), /heroMetric: \{ color: "#fff", fontSize: 40 \}/);
  // 기본 모양은 그대로
  const plain = generateAppShell(normalizeSpec({ tabs }));
  assert.match(plain, /decoration: BoxDecoration\(color: Colors\.white, borderRadius: BorderRadius\.circular\(24\)\),\n\s+child: Column/);
  assert.doesNotMatch(generateRNAppShell(normalizeSpec({ tabs })), /heroCard/);
});

test("링 게이지·진행 단계·뒤집는 카드는 홈에, 한 질문씩은 실행 화면에 놓인다", () => {
  const tabs = [
    { label: "홈", kind: "dashboard", metricLabel: "오늘 걸음", metricValue: 7200, ctaLabel: "기록하기", sectionLabel: "오늘의 운", items: ["작은 행운", "새 인연"] },
    { label: "예약", kind: "action", sectionLabel: "무엇을 받을까요", items: ["커트", "염색"] },
  ];
  const s = normalizeSpec({ tabs, motions: ["progress-ring", "live-tracker", "flip-card", "step-wizard", "wheel-picker"] });
  assert.deepEqual(motionTabs(s, "progress-ring"), [0]);
  assert.deepEqual(motionTabs(s, "step-wizard"), [1]);
  const dart = generateAppShell(s);
  for (const f of ["progress_ring", "live_tracker", "flip_card", "step_wizard"]) assert.match(dart, new RegExp(`import '${f}\\.dart';`));
  assert.match(dart, /import 'dart:async';/);
  assert.match(dart, /ProgressRing\(\n\s+progress: _value \/ _goal,/);
  assert.match(dart, /if \(mounted\) _track\(\);/);
  assert.match(dart, /front: const _FlipFront\(title: '오늘의 운'\)/); // '오늘의 오늘의' 로 겹치지 않는다
  assert.match(dart, /class _FlipFront /);
  assert.match(dart, /StepWizard\(\n\s+key: _wizard,/);
  assert.match(dart, /WizardStep\(\n\s+title: '자세히 정해 주세요',/);
  const rn = generateRNAppShell(s);
  for (const c of ["ProgressRing", "LiveTracker", "FlipCard", "StepWizard"]) assert.match(rn, new RegExp(`import \\{ ${c} \\} from "\\./${c}";`));
  assert.match(rn, /const Tab0_GOAL = 10000;/);
  assert.match(rn, /setStage\(0\);/);
  assert.match(rn, /function FlipFront\(/);
  assert.match(rn, /<StepWizard\n/);
  assert.doesNotMatch(rn, /accessibilityRole="header">\n\s+\{"무엇을 받을까요"\}/); // 한 질문씩이면 제목은 질문 안에만
  // 고르지 않으면 그대로다.
  const plain = generateAppShell(normalizeSpec({ tabs }));
  assert.doesNotMatch(plain, /ProgressRing|StepWizard|FlipCard|LiveTracker|dart:async/);
});

test("한 글자씩 답·실시간 숫자·숨쉬기 원·떠오르는 하트는 홈 카드로 놓인다", () => {
  const tabs = [
    { label: "홈", kind: "dashboard", metricLabel: "내 투자 금액", metricValue: 5230000, ctaLabel: "사기", sectionLabel: "관심 종목", items: ["가상전자 +1.2%", "미래에너지 -0.8%", "배당 모음"] },
    { label: "나", kind: "profile", items: ["설정"] },
  ];
  const motions = ["streaming-text", "value-flash", "breathing-circle", "floating-hearts"];
  const s = normalizeSpec({ tabs, motions });
  for (const m of motions) assert.deepEqual(motionTabs(s, m), [0], m);
  const dart = generateAppShell(s);
  for (const f of ["streaming_text", "value_flash", "breathing_circle", "floating_hearts"]) assert.match(dart, new RegExp(`import '${f}\\.dart';`));
  assert.match(dart, /import 'dart:async';/);
  // 이름 끝의 등락은 떼어 처음 값으로 쓰고, 없으면 기본값
  assert.match(dart, /static const _liveNames = \['가상전자', '미래에너지', '배당 모음'\];/);
  assert.match(dart, /List<double> _live = \[1\.2, -0\.8, 3\.4\];/);
  assert.match(dart, /_ticking = Timer\.periodic\(const Duration\(milliseconds: 2500\), \(_\) => _tick\(\)\);/);
  assert.match(dart, /_ticking\?\.cancel\(\);/);
  assert.match(dart, /if \(mounted\) setState\(\(\) => _asked\+\+\);/);
  assert.match(dart, /if \(_asked > 0\)\n/);
  assert.match(dart, /BreathingCircle\(\n\s+running: _breathing,/);
  assert.match(dart, /FloatingHearts\(\n\s+count: _cheers,/);
  assert.match(dart, /formatDiff: \(d\) => '\$\{d\.toStringAsFixed\(1\)\}%p',/);
  const rn = generateRNAppShell(s);
  for (const c of ["StreamingText", "ValueFlash", "BreathingCircle", "FloatingHearts"]) assert.match(rn, new RegExp(`import \\{ ${c} \\} from "\\./${c}";`));
  assert.match(rn, /const Tab0_LIVE = \["가상전자", "미래에너지", "배당 모음"\];/);
  assert.match(rn, /const LIVE_STEPS = \[0\.3, -0\.2, 0\.4, -0\.5, 0\.1\];/);
  assert.match(rn, /setAsked\(\(n\) => n \+ 1\);/);
  assert.match(rn, /<StreamingText key=\{asked\}/);
  assert.match(rn, /<BreathingCircle running=\{breathing\}/);
  assert.match(rn, /<FloatingHearts count=\{cheers\}/);
  // 고르지 않으면 타이머도 없다.
  const plain = generateAppShell(normalizeSpec({ tabs }));
  assert.doesNotMatch(plain, /dart:async|_ticking|StreamingText|BreathingCircle|FloatingHearts|ValueFlash/);
});

test("작은 재생 막대·지도 핀·카메라 찾기 틀·누르고 비교·책장 넘기기는 홈 카드로 놓인다", () => {
  const tabs = [
    { label: "홈", kind: "dashboard", metricLabel: "이번 주", metricValue: 12, ctaLabel: "담기", sectionLabel: "최근 들은 곡", items: ["새벽 산책", "몬스테라", "읽던 소설"] },
    { label: "나", kind: "profile", items: ["설정"] },
  ];
  const motions = ["mini-player", "drag-pin", "scan-frame", "hold-compare", "page-turn"];
  const s = normalizeSpec({ tabs, motions });
  for (const m of motions) assert.deepEqual(motionTabs(s, m), [0], m);
  const dart = generateAppShell(s);
  for (const f of ["mini_player", "drag_pin", "scan_frame", "hold_compare", "page_turn"]) assert.match(dart, new RegExp(`import '${f}\\.dart';`));
  assert.match(dart, /import 'dart:async';/);
  assert.match(dart, /const MiniPlayer\(\n\s+title: '새벽 산책',\n\s+subtitle: '최근 들은 곡',/);
  assert.match(dart, /PinSpot\(Offset\(300, 228\), '공원 정문'\),/);
  assert.match(dart, /int _spot = 1;/);
  assert.match(dart, /foundLabel: '새벽 산책 같아요',/);
  assert.match(dart, /_scanning = Timer\(const Duration\(milliseconds: 1800\)/);
  assert.match(dart, /_scanning\?\.cancel\(\);/);
  assert.match(dart, /const HoldCompare\(\n\s+semanticLabel: '새벽 산책 모습',/);
  assert.match(dart, /const PageTurn\(\n\s+pages: \[\n\s+'「새벽 산책」 첫 장이에요/);
  const rn = generateRNAppShell(s);
  for (const c of ["MiniPlayer", "DragPin", "ScanFrame", "HoldCompare", "PageTurn"]) assert.match(rn, new RegExp(`import \\{ ${c} \\} from "\\./${c}";`));
  assert.match(rn, /const PIN_SPOTS = \[\n\s+\{ x: 140, y: 100, label: "역 1번 출구 앞" \},/);
  assert.match(rn, /const \[spot, setSpot\] = useState\(1\);/);
  assert.match(rn, /setTimeout\(\(\) => setScan\(2\), 1800\)/);
  assert.match(rn, /const Tab0_PAGES = \[/);
  assert.match(rn, /<PageTurn pages=\{Tab0_PAGES\}/);
  // 고르지 않으면 없다.
  const plain = generateAppShell(normalizeSpec({ tabs }));
  assert.doesNotMatch(plain, /dart:async|MiniPlayer|DragPin|ScanFrame|HoldCompare|PageTurn/);  // 홈이 없는 앱(음악·영상)은 작은 재생 막대가 목록 탭마다 위에 놓인다(탭을 옮겨도 재생 막대는 남는다).
  const feedOnly = normalizeSpec({ tabs: [{ label: "둘러보기", kind: "feed", items: ["새벽 산책"] }, { label: "보관함", kind: "feed", items: ["b"] }], motions: ["mini-player"] });
  assert.deepEqual(motionTabs(feedOnly, "mini-player"), [0, 1]);
  assert.match(generateAppShell(feedOnly), /MiniPlayer\(\n\s+title: '새벽 산책',/);
  assert.match(generateRNAppShell(feedOnly), /<MiniPlayer title=\{"새벽 산책"\}/);
});

test("모든 분야에 Flutter · RN 첫 화면이 다 있다", async () => {
  const { FRAME_KINDS } = await import("../dist/frames.js");
  const { DART_FRAME_KINDS } = await import("../dist/frames-dart.js");
  const { RN_FRAME_KINDS } = await import("../dist/frames-rn.js");
  const kinds = [...new Set(Object.values(FRAME_KINDS).map((v) => v.kind))];
  assert.deepEqual(kinds.filter((k) => !DART_FRAME_KINDS.includes(k)), []);
  assert.deepEqual(kinds.filter((k) => !RN_FRAME_KINDS.includes(k)), []);
});

test("탭바와 검색은 사이트와 같은 선 아이콘을 쓰고, 어두운 분야 화면에서는 탭바도 어둡다", () => {
  const tabs = [{ label: "홈", icon: "home", kind: "dashboard" }, { label: "검색", icon: "search", kind: "feed" }, { label: "나", icon: "person", kind: "profile" }];
  const s = normalizeSpec({ tabs });
  const dart = generateAppShell(s);
  assert.match(dart, /'home': Path\(\)\n\s+\.\.moveTo\(3, 11\)/);
  assert.doesNotMatch(dart, /'wallet': Path/); // 쓰는 아이콘만 넣는다
  assert.doesNotMatch(dart, /dark:/);
  const rn = generateRNAppShell(s);
  assert.match(rn, /home: "data:image\/png;base64,/);
  assert.doesNotMatch(rn, /wallet: "data:|🏠|tabBarDark/u);
  const night = normalizeSpec({ tabs, frame: "공연" });
  assert.match(generateAppShell(night), /dark: _tab == 0,/);
  assert.match(generateRNAppShell(night), /dark && styles\.tabBarDark/);
  assert.match(generateAppShell(normalizeSpec({ tabs, frame: "음악" })), /dark: true,/); // 재생 막대가 어디서나 보인다
  for (const name of ICON_NAMES) assert.match(dartPath(ICON_PATHS[name]), /^Path\(\)\n  \.\.moveTo\(/);
});
