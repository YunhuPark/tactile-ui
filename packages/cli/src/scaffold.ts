// Tactile App Shell 생성기 — AppSpec(JSON) → lib/tactile/app_shell.dart
// 의존성 없는 순수 TS. CLI(tactile-ui scaffold)와 웹 AI Director 가 같은 파일을 쓴다.
// (웹은 apps/web/scripts/sync-sources.mjs 가 이 파일을 복사해 간다.)
//
// LLM 은 스펙만 만든다. Dart 코드는 여기서 결정적으로 생성되므로 항상 컴파일된다.

export type Persona = "crisp" | "bouncy" | "fluid";
export type ScreenKind = "dashboard" | "feed" | "action" | "profile";
export type IconName =
  | "home" | "search" | "favorite" | "person" | "chat" | "shopping" | "wallet"
  | "chart" | "settings" | "explore" | "play" | "calendar" | "list" | "notifications";

export type TabSpec = {
  label: string;
  icon: IconName;
  kind: ScreenKind;
  title: string;
  subtitle: string;
  sectionLabel: string;
  metricLabel: string;
  metricValue: number;
  metricSuffix: string;
  ctaLabel: string;
  items: string[];
};

export type AppSpec = {
  appName: string;
  tagline: string;
  persona: Persona;
  personaReason: string;
  brandColor: string;
  tabs: TabSpec[];
};

export const PERSONA_PHYSICS: Record<Persona, { label: string; stiffness: number; damping: number; color: string }> = {
  crisp: { label: "Crisp & Reliable", stiffness: 320, damping: 30, color: "#3182F6" },
  bouncy: { label: "Bouncy & Playful", stiffness: 400, damping: 18, color: "#FF6F0F" },
  fluid: { label: "Fluid & Editorial", stiffness: 180, damping: 24, color: "#7C5CFF" },
};

/** 주요 버튼을 끝까지 밀었을 때 홈 숫자가 늘어나는 폭. 금액은 1,000씩, "예약 3건" 같은 개수는 1씩. */
export const metricStep = (value: number) => (value >= 10_000 ? 1000 : 1);

export const SCREEN_KINDS: Record<ScreenKind, string> = {
  dashboard: "요약 수치(Rolling Counter) + 주요 액션(시트 + Slide to Act) + 목록(Hero)",
  feed: "카드 목록(Hero 전환) 중심 탐색 화면",
  action: "선택 칩 + Slide to Act 로 확정하는 실행 화면",
  profile: "설정·프로필 목록 화면",
};

const ICONS: Record<IconName, string> = {
  home: "home_rounded",
  search: "search_rounded",
  favorite: "favorite_rounded",
  person: "person_rounded",
  chat: "chat_bubble_rounded",
  shopping: "shopping_bag_rounded",
  wallet: "account_balance_wallet_rounded",
  chart: "insights_rounded",
  settings: "settings_rounded",
  explore: "explore_rounded",
  play: "play_circle_rounded",
  calendar: "calendar_month_rounded",
  list: "list_rounded",
  notifications: "notifications_rounded",
};
export const ICON_NAMES = Object.keys(ICONS) as IconName[];

/* ───────────── 스펙 정규화 (LLM 출력을 믿지 않는다) ───────────── */

const str = (v: unknown, fallback: string, max = 40) => {
  const s = typeof v === "string" ? v.replace(/[\u0000-\u001f]/g, " ").trim() : "";
  return (s || fallback).slice(0, max);
};
const pick = <T extends string>(v: unknown, allowed: readonly T[], fallback: T): T =>
  allowed.includes(v as T) ? (v as T) : fallback;

export function normalizeSpec(raw: unknown): AppSpec {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const persona = pick(r.persona, ["crisp", "bouncy", "fluid"] as const, "crisp");
  const color = typeof r.brandColor === "string" && /^#[0-9a-fA-F]{6}$/.test(r.brandColor.trim())
    ? r.brandColor.trim().toUpperCase()
    : PERSONA_PHYSICS[persona].color;

  const rawTabs = Array.isArray(r.tabs) ? r.tabs.slice(0, 4) : [];
  const tabs = rawTabs.map((t, i): TabSpec => {
    const o = (t && typeof t === "object" ? t : {}) as Record<string, unknown>;
    const kind = pick(o.kind, ["dashboard", "feed", "action", "profile"] as const, i === 0 ? "dashboard" : "feed");
    const items = (Array.isArray(o.items) ? o.items : [])
      .map((x) => str(x, "", 28))
      .filter(Boolean)
      .slice(0, 8);
    const label = str(o.label, `탭 ${i + 1}`, 8);
    const value = Number(o.metricValue);
    return {
      label,
      icon: pick(o.icon, ICON_NAMES, ICON_NAMES[i % ICON_NAMES.length]),
      kind,
      title: str(o.title, label, 16),
      subtitle: str(o.subtitle, "", 24),
      sectionLabel: str(o.sectionLabel, "최근 항목", 16),
      metricLabel: str(o.metricLabel, "합계", 16),
      metricValue: Number.isFinite(value) ? Math.max(0, Math.min(999_999_999, Math.round(value))) : 12_480,
      metricSuffix: str(o.metricSuffix, "", 4),
      ctaLabel: str(o.ctaLabel, "시작하기", 12),
      items: items.length ? items : ["첫 번째 항목", "두 번째 항목", "세 번째 항목", "네 번째 항목"],
    };
  });

  // 탭이 0–1개면 기본 3탭 구성으로 채운다(사용자 탭이 있으면 첫 자리에 둔다).
  if (tabs.length < 2) {
    const base = normalizeSpec({ ...r, tabs: DEFAULT_TABS });
    return { ...base, tabs: [...tabs, ...base.tabs.slice(tabs.length)] };
  }

  return {
    appName: str(r.appName, "My App", 24),
    tagline: str(r.tagline, "", 60),
    persona,
    personaReason: str(r.personaReason, "", 200),
    brandColor: color,
    tabs,
  };
}

const DEFAULT_TABS = [
  { label: "홈", icon: "home", kind: "dashboard", title: "홈", subtitle: "오늘의 요약" },
  { label: "탐색", icon: "explore", kind: "feed", title: "탐색" },
  { label: "내 정보", icon: "person", kind: "profile", title: "내 정보", items: ["알림 설정", "계정", "고객센터"] },
];

/* ───────────── Dart 생성 ───────────── */

/** Dart 작은따옴표 문자열 리터럴. $·\·'·개행을 이스케이프해 코드 주입을 막는다. */
export function dartStr(s: string): string {
  return (
    "'" +
    s
      .replace(/\\/g, "\\\\")
      .replace(/'/g, "\\'")
      .replace(/\$/g, "\\$")
      .replace(/\r?\n/g, "\\n") +
    "'"
  );
}

const initial = (s: string) => Array.from(s.trim())[0] ?? "•";

export function generateAppShell(spec: AppSpec, opts: { materialImport?: "material_ui" | "flutter" } = {}): string {
  const s = normalizeSpec(spec);
  const ph = PERSONA_PHYSICS[s.persona];
  const kinds = new Set(s.tabs.map((t) => t.kind));
  const usesList = kinds.has("dashboard") || kinds.has("feed");
  const usesSlide = kinds.has("dashboard") || kinds.has("action");

  const imports = [
    opts.materialImport === "flutter"
      ? "import 'package:flutter/material.dart';"
      : "import 'package:material_ui/material_ui.dart';",
    "import 'package:flutter/services.dart';",
    "",
    "import 'collapsing_sliver_header.dart';",
    "import 'hero_card.dart';",
    kinds.has("dashboard") ? "import 'rolling_counter.dart';" : null,
    usesSlide ? "import 'slide_to_act.dart';" : null,
    kinds.has("dashboard") ? "import 'snapping_sheet.dart';" : null,
  ].filter((x) => x !== null);

  const items = (t: TabSpec, i: number) =>
    `[\n${t.items.map((it, j) => `    _Item(${dartStr(`t${i}-${j}`)}, ${dartStr(it)}, ${dartStr(initial(it))}),`).join("\n")}\n  ]`;

  const header = (t: TabSpec) =>
    `        const CollapsingSliverHeader(\n          title: ${dartStr(t.title)},\n${t.subtitle ? `          subtitle: ${dartStr(t.subtitle)},\n` : ""}          backgroundColor: kBackground,\n        ),`;

  const tabClasses = s.tabs.map((t, i) => {
    const name = `_Tab${i}`;
    const common = `class ${name} extends StatefulWidget {\n  const ${name}();\n\n  @override\n  State<${name}> createState() => ${name}State();\n}\n\n`;
    const loading = `  bool _loading = true;\n\n  @override\n  void initState() {\n    super.initState();\n    Future<void>.delayed(const Duration(milliseconds: 900), () {\n      if (mounted) setState(() => _loading = false);\n    });\n  }\n`;
    const listSliver = (height: number) =>
      `        SliverPadding(\n          padding: const EdgeInsets.fromLTRB(20, 24, 20, 8),\n          sliver: SliverToBoxAdapter(\n            child: Text(${dartStr(t.sectionLabel)}, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),\n          ),\n        ),\n        SliverPadding(\n          padding: const EdgeInsets.symmetric(horizontal: 16),\n          sliver: SliverList.separated(\n            itemCount: _loading ? 4 : _items.length,\n            separatorBuilder: (context, index) => const SizedBox(height: 8),\n            itemBuilder: (context, i) => _loading ? const _RowSkeleton(height: ${height}) : _itemCard(context, _items[i], height: ${height}),\n          ),\n        ),`;

    if (t.kind === "dashboard") {
      return (
        common +
        `class ${name}State extends State<${name}> {\n  static const _items = ${items(t, i)};\n  int _value = ${t.metricValue};\n${loading}\n` +
        `  void _openAction() {\n    showTactileSheet<void>(\n      context,\n      spring: kSpring,\n      builder: (sheetContext) => Padding(\n        padding: const EdgeInsets.fromLTRB(20, 4, 20, 24),\n        child: Column(\n          crossAxisAlignment: CrossAxisAlignment.start,\n          children: [\n            Text(${dartStr(t.ctaLabel)}, style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w800)),\n            const SizedBox(height: 6),\n            Text(${dartStr(`${t.metricLabel}에 반영됩니다`)}, style: TextStyle(color: Colors.black.withValues(alpha: 0.5))),\n            const Spacer(),\n            SlideToAct(\n              label: ${dartStr(`밀어서 ${t.ctaLabel}`)},\n              completedLabel: '완료',\n              spring: kSpring,\n              onCompleted: () async {\n                await Future<void>.delayed(const Duration(milliseconds: 400));\n                if (mounted) setState(() => _value += ${metricStep(t.metricValue)});\n                if (sheetContext.mounted) Navigator.of(sheetContext).pop();\n              },\n            ),\n          ],\n        ),\n      ),\n    );\n  }\n\n` +
        `  @override\n  Widget build(BuildContext context) {\n    return CustomScrollView(\n      physics: _platformPhysics(context),\n      slivers: [\n${header(t)}\n` +
        `        SliverPadding(\n          padding: const EdgeInsets.fromLTRB(16, 8, 16, 0),\n          sliver: SliverToBoxAdapter(\n            child: Container(\n              padding: const EdgeInsets.all(20),\n              decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(24)),\n              child: Column(\n                crossAxisAlignment: CrossAxisAlignment.start,\n                children: [\n                  Text(${dartStr(t.metricLabel)}, style: TextStyle(color: Colors.black.withValues(alpha: 0.5))),\n                  const SizedBox(height: 6),\n                  _loading\n                      ? const Skeleton(width: 180, height: 34)\n                      : RollingCounter(\n                          value: _value,\n                          suffix: ${dartStr(t.metricSuffix)},\n                          style: const TextStyle(fontSize: 30, fontWeight: FontWeight.w800, letterSpacing: -0.5),\n                        ),\n                  const SizedBox(height: 16),\n                  TactilePressable(\n                    onTap: _openAction,\n                    child: Container(\n                      height: 48,\n                      alignment: Alignment.center,\n                      decoration: BoxDecoration(color: kBrand, borderRadius: BorderRadius.circular(14)),\n                      child: Text(${dartStr(t.ctaLabel)}, style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700)),\n                    ),\n                  ),\n                ],\n              ),\n            ),\n          ),\n        ),\n` +
        `${listSliver(72)}\n        const SliverToBoxAdapter(child: SizedBox(height: 32)),\n      ],\n    );\n  }\n}\n`
      );
    }

    if (t.kind === "feed") {
      return (
        common +
        `class ${name}State extends State<${name}> {\n  static const _items = ${items(t, i)};\n${loading}\n` +
        `  @override\n  Widget build(BuildContext context) {\n    return CustomScrollView(\n      physics: _platformPhysics(context),\n      slivers: [\n${header(t)}\n${listSliver(96)}\n        const SliverToBoxAdapter(child: SizedBox(height: 32)),\n      ],\n    );\n  }\n}\n`
      );
    }

    if (t.kind === "action") {
      return (
        common +
        `class ${name}State extends State<${name}> {\n  static const _items = ${items(t, i)};\n  int _selected = 0;\n  int _round = 0;\n\n` +
        `  @override\n  Widget build(BuildContext context) {\n    return CustomScrollView(\n      physics: _platformPhysics(context),\n      slivers: [\n${header(t)}\n` +
        `        SliverPadding(\n          padding: const EdgeInsets.fromLTRB(16, 8, 16, 32),\n          sliver: SliverToBoxAdapter(\n            child: Container(\n              padding: const EdgeInsets.all(20),\n              decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(24)),\n              child: Column(\n                crossAxisAlignment: CrossAxisAlignment.start,\n                children: [\n                  Text(${dartStr(t.sectionLabel)}, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),\n                  const SizedBox(height: 12),\n                  Wrap(\n                    spacing: 8,\n                    runSpacing: 8,\n                    children: [\n                      for (var i = 0; i < _items.length; i++)\n                        ChoiceChip(\n                          label: Text(_items[i].title),\n                          selected: _selected == i,\n                          onSelected: (_) {\n                            HapticFeedback.selectionClick();\n                            setState(() => _selected = i);\n                          },\n                        ),\n                    ],\n                  ),\n                  const SizedBox(height: 28),\n                  SlideToAct(\n                    key: ValueKey(_round),\n                    label: ${dartStr(`밀어서 ${t.ctaLabel}`)},\n                    completedLabel: '완료',\n                    spring: kSpring,\n                    onCompleted: () async {\n                      await Future<void>.delayed(const Duration(milliseconds: 900));\n                      if (mounted) setState(() => _round++);\n                    },\n                  ),\n                ],\n              ),\n            ),\n          ),\n        ),\n      ],\n    );\n  }\n}\n`
      );
    }

    // profile
    return (
      common +
      `class ${name}State extends State<${name}> {\n  static const _items = ${items(t, i)};\n\n` +
      `  @override\n  Widget build(BuildContext context) {\n    return CustomScrollView(\n      physics: _platformPhysics(context),\n      slivers: [\n${header(t)}\n` +
      `        SliverPadding(\n          padding: const EdgeInsets.fromLTRB(16, 8, 16, 32),\n          sliver: SliverList.separated(\n            itemCount: _items.length,\n            separatorBuilder: (context, index) => const SizedBox(height: 8),\n            itemBuilder: (context, i) => TactilePressable(\n              onTap: () => Navigator.of(context).push(TactilePageRoute<void>(builder: (_) => _DetailPage(item: _items[i]))),\n              child: Container(\n                height: 56,\n                padding: const EdgeInsets.symmetric(horizontal: 16),\n                decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16)),\n                child: Row(\n                  children: [\n                    Expanded(child: Text(_items[i].title, style: const TextStyle(fontWeight: FontWeight.w600))),\n                    const Icon(Icons.chevron_right_rounded, color: Colors.black26),\n                  ],\n                ),\n              ),\n            ),\n          ),\n        ),\n      ],\n    );\n  }\n}\n`
    );
  });

  const itemCard = usesList
    ? `
Widget _itemCard(BuildContext context, _Item item, {double height = 72}) {
  return HeroCard(
    tag: 'item-\${item.id}',
    color: Colors.white,
    onTap: () => Navigator.of(context).push(TactilePageRoute<void>(builder: (_) => _DetailPage(item: item))),
    child: SizedBox(
      height: height,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16),
        child: Row(
          children: [
            CircleAvatar(
              backgroundColor: kBrand.withValues(alpha: 0.12),
              child: Text(item.initial, style: const TextStyle(color: kBrand, fontWeight: FontWeight.w700)),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Text(item.title, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontWeight: FontWeight.w600)),
            ),
            const Icon(Icons.chevron_right_rounded, color: Colors.black26),
          ],
        ),
      ),
    ),
  );
}

class _RowSkeleton extends StatelessWidget {
  const _RowSkeleton({required this.height});
  final double height;

  @override
  Widget build(BuildContext context) {
    return Container(
      height: height,
      padding: const EdgeInsets.symmetric(horizontal: 16),
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(20)),
      child: const Row(
        children: [
          Skeleton(width: 40, height: 40, radius: 20),
          SizedBox(width: 12),
          Skeleton(width: 140, height: 14),
        ],
      ),
    );
  }
}
`
    : "";

  const hex = s.brandColor.replace("#", "").toUpperCase();
  return `// GENERATED by Tactile App Director — ${s.appName}
// persona: ${ph.label} (stiffness ${ph.stiffness} / damping ${ph.damping}) · brand ${s.brandColor}
//
// 사용법: npx tactile-ui add fintech-wallet  (모션 템플릿을 lib/tactile/ 로 복사)
//        이 파일을 lib/tactile/app_shell.dart 로 저장하고
//        void main() => runApp(const TactileAppShell());
${imports.join("\n")}

const kBrand = Color(0xFF${hex});
const kBackground = Color(0xFFF2F4F6);
const kSpring = SpringDescription(mass: 1, stiffness: ${ph.stiffness}, damping: ${ph.damping});

class TactileAppShell extends StatelessWidget {
  const TactileAppShell({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: ${dartStr(s.appName)},
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(seedColor: kBrand, primary: kBrand),
        scaffoldBackgroundColor: kBackground,
      ),
      home: const _Shell(),
    );
  }
}

class _Shell extends StatefulWidget {
  const _Shell();

  @override
  State<_Shell> createState() => _ShellState();
}

class _ShellState extends State<_Shell> {
  int _tab = 0;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: IndexedStack(
        index: _tab,
        children: const [${s.tabs.map((_, i) => `_Tab${i}()`).join(", ")}],
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _tab,
        onDestinationSelected: (i) {
          if (i != _tab) HapticFeedback.selectionClick();
          setState(() => _tab = i);
        },
        destinations: const [
${s.tabs.map((t) => `          NavigationDestination(icon: Icon(Icons.${ICONS[t.icon]}), label: ${dartStr(t.label)}),`).join("\n")}
        ],
      ),
    );
  }
}

ScrollPhysics _platformPhysics(BuildContext context) {
  final platform = Theme.of(context).platform;
  return platform == TargetPlatform.iOS || platform == TargetPlatform.macOS
      ? const BouncingScrollPhysics(parent: AlwaysScrollableScrollPhysics())
      : const ClampingScrollPhysics();
}

class _Item {
  const _Item(this.id, this.title, this.initial);
  final String id;
  final String title;
  final String initial;
}
${itemCard}
class _DetailPage extends StatelessWidget {
  const _DetailPage({required this.item});
  final _Item item;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.white,
      appBar: AppBar(backgroundColor: Colors.white, surfaceTintColor: Colors.transparent),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          HeroSurface(
            tag: 'item-\${item.id}',
            color: kBrand.withValues(alpha: 0.08),
            radius: 28,
            child: Padding(
              padding: const EdgeInsets.all(28),
              child: Column(
                children: [
                  CircleAvatar(
                    radius: 28,
                    backgroundColor: Colors.white,
                    child: Text(item.initial, style: const TextStyle(color: kBrand, fontSize: 22, fontWeight: FontWeight.w700)),
                  ),
                  const SizedBox(height: 12),
                  Text(item.title, textAlign: TextAlign.center, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w700)),
                ],
              ),
            ),
          ),
          const SizedBox(height: 16),
          const ListTile(title: Text('상세 정보'), trailing: Text('—')),
        ],
      ),
    );
  }
}

${tabClasses.join("\n")}`;
}

/* ───────────── React Native(Expo) 생성 ───────────── */

/** JS 문자열 리터럴. JSON 이스케이프라 따옴표·역슬래시·개행·${} 모두 안전하다(템플릿 리터럴을 쓰지 않음). */
export function jsStr(s: string): string {
  return JSON.stringify(s).replace(/[\u2028\u2029]/g, (c) => (c === "\u2028" ? "\\u2028" : "\\u2029"));
}

/** 아이콘 폰트 의존성을 늘리지 않으려고 RN 탭바는 이모지를 쓴다. */
const RN_ICONS: Record<IconName, string> = {
  home: "🏠", search: "🔍", favorite: "❤️", person: "👤", chat: "💬", shopping: "🛍️", wallet: "👛",
  chart: "📈", settings: "⚙️", explore: "🧭", play: "▶️", calendar: "📅", list: "📋", notifications: "🔔",
};

/** RN App Shell 이 쓰는 Tactile 템플릿(=fintech-wallet 키트의 구성 모션)과 그 외부 패키지 */
export const RN_SHELL_DEPENDENCIES = ["expo-haptics", "react-native-reanimated", "react-native-gesture-handler"];

export function generateRNAppShell(spec: AppSpec): string {
  const s = normalizeSpec(spec);
  const ph = PERSONA_PHYSICS[s.persona];
  const kinds = new Set(s.tabs.map((t) => t.kind));
  const usesSlide = kinds.has("dashboard") || kinds.has("action");

  const imports = [
    `import * as Haptics from "expo-haptics";`,
    `import { useEffect, useRef, useState, type ReactNode } from "react";`,
    `import { AccessibilityInfo, Animated, ${kinds.has("dashboard") ? "Modal, " : ""}Platform, Pressable, StatusBar, StyleSheet, Text, View, type DimensionValue } from "react-native";`,
    `import { GestureHandlerRootView } from "react-native-gesture-handler";`,
    `import { CollapsingHeaderScrollView } from "./CollapsingHeader";`,
    `import { HeroCard } from "./HeroCard";`,
    kinds.has("dashboard") ? `import { RollingCounter } from "./RollingCounter";` : null,
    usesSlide ? `import { SlideToAct } from "./SlideToAct";` : null,
    kinds.has("dashboard") ? `import { SnappingSheet } from "./SnappingSheet";` : null,
  ].filter((x) => x !== null);

  const items = (t: TabSpec, i: number) =>
    `[\n${t.items.map((it, j) => `  { id: ${jsStr(`t${i}-${j}`)}, title: ${jsStr(it)}, initial: ${jsStr(initial(it))} },`).join("\n")}\n]`;

  const header = (t: TabSpec) =>
    `<CollapsingHeaderScrollView title={${jsStr(t.title)}}${t.subtitle ? ` subtitle={${jsStr(t.subtitle)}}` : ""} topInset={topInset} backgroundColor={BACKGROUND} contentStyle={styles.content}>`;

  const list = (t: TabSpec, height: number) => `        <Text style={styles.section} accessibilityRole="header">
          {${jsStr(t.sectionLabel)}}
        </Text>
        {loading ? (
          <RowSkeleton height={${height}} />
        ) : (
          <View style={styles.list}>
            {ITEMS.map((item) => (
              <ItemCard key={item.id} item={item} height={${height}} topInset={topInset} />
            ))}
          </View>
        )}`;

  const useLoading = `  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 900);
    return () => clearTimeout(t);
  }, []);`;

  const tabs = s.tabs.map((t, i) => {
    const name = `Tab${i}`;
    const data = `const ${name}_ITEMS: Item[] = ${items(t, i)};\n\n`;
    const open = `function ${name}({ topInset }: { topInset: number }) {\n  const ITEMS = ${name}_ITEMS;\n`;

    if (t.kind === "dashboard") {
      return (
        data + open +
        `  const [value, setValue] = useState(${t.metricValue});
  const [open, setOpen] = useState(false);
${useLoading}
  return (
    <View style={styles.fill}>
      ${header(t)}
        <View style={styles.card}>
          <Text style={styles.muted}>{${jsStr(t.metricLabel)}}</Text>
          {loading ? (
            <Breathing label="불러오는 중">
              <Block width={180} height={34} />
            </Breathing>
          ) : (
            <RollingCounter value={value} suffix={${jsStr(t.metricSuffix)}} style={styles.metric} />
          )}
          <Press label={${jsStr(t.ctaLabel)}} onPress={() => setOpen(true)} style={[styles.button, { backgroundColor: BRAND }]}>
            <Text style={styles.buttonText}>{${jsStr(t.ctaLabel)}}</Text>
          </Press>
        </View>
${list(t, 72)}
      </CollapsingHeaderScrollView>
      <Modal visible={open} transparent animationType="none" statusBarTranslucent onRequestClose={() => setOpen(false)}>
        <SnappingSheet detents={[0.45, 0.9]} initialDetent={0} animateIn spring={SPRING} onDismiss={() => setOpen(false)}>
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>{${jsStr(t.ctaLabel)}}</Text>
            <Text style={styles.muted}>{${jsStr(`${t.metricLabel}에 반영됩니다`)}}</Text>
            <View style={{ height: 28 }} />
            <SlideToAct
              label={${jsStr(`밀어서 ${t.ctaLabel}`)}}
              doneLabel="완료"
              color={BRAND}
              spring={SPRING}
              onComplete={async () => {
                await new Promise((r) => setTimeout(r, 400)); // 실제 앱: await api.…()
                setValue((v) => v + ${metricStep(t.metricValue)});
                setTimeout(() => setOpen(false), 600); // 완료 표시를 본 뒤 닫는다
              }}
            />
          </View>
        </SnappingSheet>
      </Modal>
    </View>
  );
}
`
      );
    }

    if (t.kind === "feed") {
      return (
        data + open + useLoading +
        `
  return (
    ${header(t)}
${list(t, 96)}
    </CollapsingHeaderScrollView>
  );
}
`
      );
    }

    if (t.kind === "action") {
      return (
        data + open +
        `  const [selected, setSelected] = useState(0);
  const [round, setRound] = useState(0);
  return (
    ${header(t)}
      <View style={styles.card}>
        <Text style={styles.sectionInCard} accessibilityRole="header">
          {${jsStr(t.sectionLabel)}}
        </Text>
        <View style={styles.chips}>
          {ITEMS.map((item, i) => (
            <Pressable
              key={item.id}
              accessibilityRole="radio"
              accessibilityState={{ selected: selected === i }}
              onPress={() => {
                Haptics.selectionAsync();
                setSelected(i);
              }}
              style={[styles.chip, selected === i && { backgroundColor: BRAND }]}
            >
              <Text style={[styles.chipText, selected === i && { color: "#fff" }]}>{item.title}</Text>
            </Pressable>
          ))}
        </View>
        <View style={{ height: 28 }} />
        <SlideToAct
          key={round}
          label={${jsStr(`밀어서 ${t.ctaLabel}`)}}
          doneLabel="완료"
          color={BRAND}
          spring={SPRING}
          onComplete={async () => {
            await new Promise((r) => setTimeout(r, 900)); // 실제 앱: await api.…(ITEMS[selected])
            setRound((n) => n + 1);
          }}
        />
      </View>
    </CollapsingHeaderScrollView>
  );
}
`
      );
    }

    // profile
    return (
      data + open +
      `  return (
    ${header(t)}
      <View style={styles.list}>
        {ITEMS.map((item) => (
          <HeroCard key={item.id} radius={16} backgroundColor="#fff" accessibilityLabel={item.title} renderDetail={({ close }) => <Detail item={item} onClose={close} topInset={topInset} />}>
            <View style={styles.profileRow}>
              <Text style={styles.itemTitle}>{item.title}</Text>
              <Text style={styles.chevron}>›</Text>
            </View>
          </HeroCard>
        ))}
      </View>
    </CollapsingHeaderScrollView>
  );
}
`
    );
  });

  return `// GENERATED by Tactile App Director — ${s.appName.replace(/[\r\n]/g, " ")}
// persona: ${ph.label} (stiffness ${ph.stiffness} / damping ${ph.damping}) · brand ${s.brandColor}
// React Native 0.76+ (Expo SDK 52+) · 같은 폴더의 Tactile 템플릿만 조립 (내비게이션 라이브러리 없음)
//
// 사용법: npx tactile-ui scaffold --spec app-spec.json   (구성 템플릿 5개가 함께 복사된다)
//        npx expo install ${RN_SHELL_DEPENDENCIES.join(" ")}
//        export default function App() { return <TactileAppShell topInset={insets.top} bottomInset={insets.bottom} />; }
${imports.join("\n")}

const BRAND = ${jsStr(s.brandColor)};
const BACKGROUND = "#F2F4F6";
const SPRING = { stiffness: ${ph.stiffness}, damping: ${ph.damping}, mass: 1 };
const APP_NAME = ${jsStr(s.appName)};

type Item = { id: string; title: string; initial: string };

const TABS: { label: string; icon: string; Screen: (p: { topInset: number }) => ReactNode }[] = [
${s.tabs.map((t, i) => `  { label: ${jsStr(t.label)}, icon: ${jsStr(RN_ICONS[t.icon])}, Screen: Tab${i} },`).join("\n")}
];

/** 탭바 + ${s.tabs.length}개 화면. 노치·홈 인디케이터 여백은 useSafeAreaInsets() 값을 넘기면 정확하다. */
export function TactileAppShell({
  topInset = Platform.OS === "android" ? (StatusBar.currentHeight ?? 24) : 47,
  bottomInset = Platform.OS === "ios" ? 34 : 0,
}: {
  topInset?: number;
  bottomInset?: number;
}) {
  const [tab, setTab] = useState(0);
  return (
    <GestureHandlerRootView style={styles.app} accessibilityLabel={APP_NAME}>
      {/* 화면을 언마운트하지 않아 탭을 오가도 스크롤 위치·입력이 유지된다(Flutter IndexedStack 과 같음) */}
      {TABS.map(({ Screen, label }, i) => (
        <View key={label} style={[StyleSheet.absoluteFill, { bottom: 56 + bottomInset }, i !== tab && styles.hidden]} pointerEvents={i === tab ? "auto" : "none"} accessibilityElementsHidden={i !== tab} importantForAccessibility={i === tab ? "auto" : "no-hide-descendants"}>
          <Screen topInset={topInset} />
        </View>
      ))}
      <View style={[styles.tabBar, { paddingBottom: bottomInset }]} accessibilityRole="tablist">
        {TABS.map((t, i) => (
          <Pressable
            key={t.label}
            accessibilityRole="tab"
            accessibilityLabel={t.label}
            accessibilityState={{ selected: i === tab }}
            onPress={() => {
              if (i !== tab) Haptics.selectionAsync();
              setTab(i);
            }}
            style={styles.tabItem}
          >
            <Text style={[styles.tabIcon, i !== tab && styles.dim]}>{t.icon}</Text>
            <Text style={[styles.tabText, i === tab && { color: BRAND, fontWeight: "700" }]}>{t.label}</Text>
          </Pressable>
        ))}
      </View>
    </GestureHandlerRootView>
  );
}

${tabs.join("\n")}
function ItemCard({ item, height, topInset }: { item: Item; height: number; topInset: number }) {
  return (
    <HeroCard radius={20} backgroundColor="#fff" accessibilityLabel={item.title} renderDetail={({ close }) => <Detail item={item} onClose={close} topInset={topInset} />}>
      <View style={[styles.row, { height }]}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{item.initial}</Text>
        </View>
        <Text style={[styles.itemTitle, styles.fill]} numberOfLines={1}>
          {item.title}
        </Text>
        <Text style={styles.chevron}>›</Text>
      </View>
    </HeroCard>
  );
}

function Detail({ item, onClose, topInset }: { item: Item; onClose: () => void; topInset: number }) {
  return (
    <View style={[styles.fill, styles.detail, { paddingTop: topInset + 8 }]}>
      <Pressable accessibilityRole="button" accessibilityLabel="뒤로" onPress={onClose} hitSlop={12} style={styles.back}>
        <Text style={styles.backText}>‹</Text>
      </Pressable>
      <View style={styles.hero}>
        <View style={[styles.avatar, styles.avatarLg]}>
          <Text style={[styles.avatarText, { fontSize: 22 }]}>{item.initial}</Text>
        </View>
        <Text style={styles.heroTitle}>{item.title}</Text>
      </View>
      <View style={styles.kv}>
        <Text style={styles.muted}>상세 정보</Text>
        <Text style={styles.muted}>—</Text>
      </View>
    </View>
  );
}

/** 눌림 스케일 + lightImpact 가 있는 버튼 */
function Press({ children, onPress, label, style }: { children: ReactNode; onPress: () => void; label: string; style: object }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPressIn={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
      onPress={onPress}
      style={({ pressed }) => [style, { transform: [{ scale: pressed ? 0.97 : 1 }] }]}
    >
      {children}
    </Pressable>
  );
}

function RowSkeleton({ height }: { height: number }) {
  return (
    <Breathing label="불러오는 중">
      <View style={styles.list}>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={[styles.row, styles.skeletonRow, { height }]}>
            <Block circle height={40} />
            <Block width={140} height={14} />
          </View>
        ))}
      </View>
    </Breathing>
  );
}

/** 자리표시 로딩: 회색 블록이 천천히 숨 쉰다(1.2초 주기). 빈 화면·스피너 단독 대신. */
function Breathing({ children, label }: { children: ReactNode; label: string }) {
  const o = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    let alive = true;
    let loop: Animated.CompositeAnimation | null = null;
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (reduce || !alive) return;
      loop = Animated.loop(
        Animated.sequence([
          Animated.timing(o, { toValue: 0.5, duration: 600, useNativeDriver: true }),
          Animated.timing(o, { toValue: 1, duration: 600, useNativeDriver: true }),
        ]),
      );
      loop.start();
    });
    return () => {
      alive = false;
      loop?.stop();
    };
  }, [o]);
  return (
    <Animated.View style={{ opacity: o }} accessible accessibilityLabel={label} accessibilityRole="progressbar">
      {children}
    </Animated.View>
  );
}

function Block({ width = "100%", height = 16, circle = false }: { width?: DimensionValue; height?: number; circle?: boolean }) {
  return <View style={{ width: circle ? height : width, height, borderRadius: circle ? height / 2 : 8, backgroundColor: "#E5E8EB" }} />;
}

const styles = StyleSheet.create({
  app: { backgroundColor: BACKGROUND, flex: 1 },
  avatar: { alignItems: "center", backgroundColor: BRAND + "1F", borderRadius: 20, height: 40, justifyContent: "center", width: 40 },
  avatarLg: { backgroundColor: "#fff", borderRadius: 28, height: 56, width: 56 },
  avatarText: { color: BRAND, fontWeight: "700" },
  back: { height: 44, justifyContent: "center", paddingHorizontal: 16, width: 56 },
  backText: { color: "#191F28", fontSize: 32 },
  button: { alignItems: "center", borderRadius: 14, height: 48, justifyContent: "center", marginTop: 16 },
  buttonText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  card: { backgroundColor: "#fff", borderRadius: 24, gap: 6, marginHorizontal: 16, marginTop: 8, padding: 20 },
  chevron: { color: "#C4C9D0", fontSize: 22 },
  chip: { backgroundColor: "#F2F4F6", borderRadius: 18, paddingHorizontal: 14, paddingVertical: 8 },
  chipText: { color: "#333D4B", fontWeight: "600" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 6 },
  content: { paddingBottom: 32 },
  detail: { backgroundColor: "#fff" },
  dim: { opacity: 0.45 },
  fill: { flex: 1 },
  hero: { alignItems: "center", backgroundColor: BRAND + "14", borderRadius: 28, gap: 12, margin: 16, padding: 28 },
  heroTitle: { color: "#191F28", fontSize: 20, fontWeight: "700", textAlign: "center" },
  hidden: { opacity: 0 },
  itemTitle: { color: "#191F28", fontSize: 16, fontWeight: "600" },
  kv: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 24, paddingVertical: 14 },
  list: { gap: 8, paddingHorizontal: 16 },
  metric: { color: "#191F28", fontSize: 30, fontWeight: "800", letterSpacing: -0.5 },
  muted: { color: "#6B7684", fontSize: 15 },
  profileRow: { alignItems: "center", flexDirection: "row", height: 56, justifyContent: "space-between", paddingHorizontal: 16 },
  row: { alignItems: "center", flexDirection: "row", gap: 12, paddingHorizontal: 16 },
  section: { color: "#191F28", fontSize: 17, fontWeight: "700", paddingBottom: 8, paddingHorizontal: 20, paddingTop: 24 },
  sectionInCard: { color: "#191F28", fontSize: 17, fontWeight: "700" },
  sheet: { paddingBottom: 24, paddingHorizontal: 20, paddingTop: 4 },
  sheetTitle: { color: "#191F28", fontSize: 22, fontWeight: "800" },
  skeletonRow: { backgroundColor: "#fff", borderRadius: 20 },
  tabBar: { backgroundColor: "#fff", borderTopColor: "#E5E8EB", borderTopWidth: StyleSheet.hairlineWidth, bottom: 0, flexDirection: "row", left: 0, position: "absolute", right: 0 },
  tabIcon: { fontSize: 18 },
  tabItem: { alignItems: "center", flex: 1, gap: 2, height: 56, justifyContent: "center" },
  tabText: { color: "#8B95A1", fontSize: 12 },
});
`;
}
