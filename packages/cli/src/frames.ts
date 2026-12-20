// 분야별 첫 화면(프레임) — 스펙의 frame(분야 이름)이 있으면 첫 탭을 그 분야에 맞는 화면으로 바꾼다.
// 웹 미리보기(apps/web/components/frames)와 같은 흐름을 Flutter · React Native 로 만든다.
// 화면 코드는 frames-dart.ts · frames-rn.ts 에 있고, 여기에는 분야 → 화면 종류 표만 둔다.

export type FrameKind =
  | "places" | "homes" | "trip" | "ride" | "transit" | "trail" | "weather" | "scan" | "booking" | "hotspot"
  | "grocery" | "shop" | "market" | "fashion" | "beauty" | "gift" | "order" | "cooking" | "waitlist" | "diet"
  | "health" | "pills" | "workout" | "golf" | "sleep" | "book" | "news" | "game" | "match" | "fandom"
  | "music" | "video" | "toon" | "seats" | "photo" | "piano" | "draw" | "tarot" | "chat" | "club"
  | "survey" | "dating" | "donate" | "todo" | "calendar" | "clock" | "jobs" | "school" | "ai" | "lesson"
  | "baby" | "care" | "diary" | "pet";

/** dark: 어두운 화면(글자가 밝다), top: 화면 맨 위(상태 표시줄 뒤) 색 */
export type FrameInfo = { kind: FrameKind; dark?: boolean; top?: string };

const k = (kind: FrameKind, top?: string): FrameInfo => (top ? { kind, dark: top !== "#4A90D9", top } : { kind });

/** 분야 이름 → 화면 종류. 돈 분야(송금 · 가계부 · 보험 · 투자 · 포인트)는 숫자 카드 화면을 그대로 쓴다. */
export const FRAME_KINDS: Record<string, FrameInfo> = {
  지도: k("places"),
  "집 구하기": k("homes"),
  여행: k("trip"),
  이동: k("ride"),
  대중교통: k("transit"),
  날씨: k("weather", "#4A90D9"),
  자동차: k("scan", "#000000"),
  집안일: k("booking"),
  인테리어: k("hotspot"),
  장보기: k("grocery"),
  쇼핑: k("shop"),
  중고거래: k("market"),
  패션: k("fashion"),
  뷰티: k("beauty"),
  선물: k("gift"),
  주문: k("order"),
  요리: k("cooking"),
  맛집: k("waitlist"),
  식단: k("diet"),
  건강: k("health"),
  "약 챙기기": k("pills"),
  운동: k("workout"),
  골프: k("golf"),
  "명상·수면": k("sleep", "#0B1026"),
  아웃도어: k("trail"),
  독서: k("book"),
  뉴스: k("news"),
  게임: k("game", "#1E1B4B"),
  "승부 예측": k("match", "#0B1F14"),
  팬덤: k("fandom", "#000000"),
  음악: k("music", "#121212"),
  영상: k("video", "#0F0F0F"),
  웹툰: k("toon"),
  공연: k("seats", "#111111"),
  사진: k("photo", "#000000"),
  악기: k("piano", "#111827"),
  "그림·글쓰기": k("draw"),
  식물: k("scan", "#000000"),
  운세: k("tarot", "#1A1033"),
  채팅: k("chat"),
  모임: k("club"),
  "설문·투표": k("survey"),
  데이팅: k("dating"),
  기부: k("donate"),
  "할 일": k("todo"),
  일정: k("calendar"),
  근태: k("clock"),
  취업: k("jobs"),
  "학교·학원": k("school"),
  "AI 비서": k("ai"),
  번역: k("scan", "#000000"),
  공부: k("lesson"),
  예약: k("booking"),
  육아: k("baby"),
  돌봄: k("care"),
  일기: k("diary"),
  반려동물: k("pet"),
};

export const FRAME_NAMES = Object.keys(FRAME_KINDS);

export const frameInfo = (frame: string | undefined): FrameInfo | undefined =>
  frame && Object.prototype.hasOwnProperty.call(FRAME_KINDS, frame) ? FRAME_KINDS[frame] : undefined;

/** import 줄 묶기 — 같은 모듈에서 가져오는 이름을 합치고, 같은 줄은 한 번만 남긴다. (TS) */
export function mergeJsImports(lines: string[]): string[] {
  const named = new Map<string, string[]>();
  const order: string[] = [];
  const other: string[] = [];
  for (const line of lines) {
    const m = line.match(/^import \{ ([^}]*) \} from "([^"]+)";$/);
    if (!m) {
      if (!other.includes(line)) other.push(line);
      if (!order.includes(line)) order.push(line);
      continue;
    }
    const [, names, mod] = m;
    if (!named.has(mod)) {
      named.set(mod, []);
      order.push(`\u0000${mod}`);
    }
    const list = named.get(mod)!;
    for (const n of names.split(",").map((x) => x.trim()).filter(Boolean)) if (!list.includes(n)) list.push(n);
  }
  return order.map((o) => {
    if (!o.startsWith("\u0000")) return o;
    const mod = o.slice(1);
    // 타입 import 는 뒤로, 나머지는 원래 순서
    const list = named.get(mod)!;
    const plain = list.filter((n) => !n.startsWith("type ")).sort((a, b) => a.localeCompare(b));
    const types = list.filter((n) => n.startsWith("type ")).sort((a, b) => a.localeCompare(b));
    return `import { ${[...plain, ...types].join(", ")} } from "${mod}";`;
  });
}

/** Dart import 줄 묶기: dart: → package: → 같은 폴더 파일 순서, 같은 줄은 한 번만 */
export function mergeDartImports(lines: string[]): string[] {
  const uniq = [...new Set(lines.filter((l) => l.startsWith("import ")))];
  const group = (pre: (l: string) => boolean) => uniq.filter(pre).sort();
  const dart = group((l) => l.startsWith("import 'dart:"));
  const pkg = group((l) => l.startsWith("import 'package:"));
  const local = group((l) => !l.startsWith("import 'dart:") && !l.startsWith("import 'package:"));
  return [dart, pkg, local].filter((g) => g.length).flatMap((g, i) => (i ? ["", ...g] : g));
}

/**
 * 분야 화면으로 첫 탭을 바꾸면, 원래 첫 탭만 쓰던 보조 코드가 남는다(그대로 두면 미사용 경고).
 * 파일 맨 왼쪽에서 시작하는 선언 덩어리 가운데, 이름이 자기 선언에서만 나오는 것을 지운다. 없어질 때까지 되풀이한다.
 * 쓰지 않게 된 import 이름도 함께 지운다(TS). Dart 는 밑줄로 시작하는 비공개 선언만 지운다.
 */
export function pruneUnused(code: string, lang: "ts" | "dart"): string {
  const decl =
    lang === "ts"
      ? /^(?:function\*? |const |let |type |class )([A-Za-z_$][\w$]*)/
      : /^(?:class |const |final |(?:[A-Z][\w<>?, ]*|void|int|double|bool|String) )(_[\w]+)/;
  for (let round = 0; round < 20; round++) {
    const lines = code.split("\n");
    // 덩어리 나누기: 맨 왼쪽에서 시작하는 줄(닫는 괄호 제외)이 새 덩어리를 연다. 바로 위 주석은 그 덩어리에 붙인다.
    const chunks: { start: number; end: number; name?: string }[] = [];
    let i = 0;
    while (i < lines.length) {
      const start = i;
      // 주석 줄은 다음 선언에 붙인다
      while (i < lines.length && /^(\/\/\/?|\/\*\*| \*)/.test(lines[i])) i++;
      const m = i < lines.length ? lines[i].match(decl) : null;
      i++;
      while (i < lines.length && (lines[i] === "" ? false : /^[\s})\]]/.test(lines[i]))) i++;
      chunks.push({ start, end: i, name: m?.[1] });
      // 빈 줄은 덩어리 사이 간격으로 둔다
      while (i < lines.length && lines[i] === "") {
        chunks.push({ start: i, end: i + 1 });
        i++;
      }
    }
    const count = (name: string) => (code.match(new RegExp(`(?<![\\w$])${name.replace(/\$/g, "\\$")}(?![\\w$])`, "g")) ?? []).length;
    const dead = chunks.filter((c) => c.name && count(c.name) === 1);
    let next = code;
    if (dead.length) {
      const drop = new Set(dead.flatMap((c) => Array.from({ length: c.end - c.start }, (_, k) => c.start + k)));
      // 지운 덩어리 바로 뒤 빈 줄도 하나 지운다
      for (const c of dead) if (lines[c.end] === "") drop.add(c.end);
      next = lines.filter((_, k) => !drop.has(k)).join("\n");
    }
    if (lang === "ts") {
      next = next.replace(/^import \{ ([^}]*) \} from "([^"]+)";\n/gm, (line, names: string, mod: string) => {
        const body = next.replace(line, "");
        const keep = names
          .split(",")
          .map((n) => n.trim())
          .filter((n) => {
            const local = n.replace(/^type /, "").split(" as ").pop()!.trim();
            return new RegExp(`(?<![\\w$])${local}(?![\\w$])`).test(body);
          });
        return keep.length ? `import { ${keep.join(", ")} } from "${mod}";\n` : "";
      });
    }
    if (next === code) return code;
    code = next;
  }
  return code;
}

/* ───────────── 화면 안에 넣는 예시 자료(두 프레임워크가 함께 쓴다) ───────────── */

export type BookFrame = { title: string; color: string; services: string[][]; wheelLabel: string; wheelItems: string[]; steps: string[] };

const BOOK_FRAMES: Record<string, BookFrame> = {
  예약: {
    title: "머리 하러 가기",
    color: "#7048E8",
    services: [
      ["커트", "40분 · 25,000원"],
      ["펌", "2시간 · 89,000원"],
      ["염색", "1시간 30분 · 70,000원"],
    ],
    wheelLabel: "인원",
    wheelItems: ["1명", "2명", "3명"],
    steps: ["예약 확정", "방문 하루 전 알림", "방문", "완료"],
  },
  집안일: {
    title: "집 청소 맡기기",
    color: "#0CA678",
    services: [
      ["기본 청소", "3시간 · 45,000원"],
      ["꼼꼼 청소", "5시간 · 75,000원"],
      ["이사 청소", "8시간 · 160,000원"],
    ],
    wheelLabel: "평수",
    wheelItems: ["10평대", "20평대", "30평대", "40평대"],
    steps: ["예약 확정", "매니저 배정", "방문 중", "완료"],
  },
};

/** 예약형 화면(예약·집안일)의 예시 자료. 다른 분야 이름이면 예약 것을 쓴다 */
export const bookFrame = (name: string): BookFrame => BOOK_FRAMES[name] ?? BOOK_FRAMES["예약"];
