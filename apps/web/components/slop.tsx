"use client";

// Motion Library 의 Before(AI 슬롭) 화면들.
// 각 모션 데모와 같은 상황을 '흔히 AI 가 처음 만들어 주는 방식'으로 만든다:
// 숫자 즉시 교체, 확인 대화상자, 고정 높이 시트, 선형 전환, 가운데 스피너, 햅틱 없음.
// 일부러 나쁘게 만든 것이므로 여기서는 haptic()·스프링을 쓰지 않는다.
import { useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import type { ItemId } from "@/lib/catalog";
import { HomeIndicator, ScreenRoot, StatusBar } from "@/components/phone";

const BG = "#F2F4F6";
const won = (n: number) => `${n.toLocaleString("ko-KR")}원`;

export type Slop = { Screen: ComponentType; issues: { rule: string; text: string }[] };

/* ───────────── 공통 부품 (일부러 밋밋하게) ───────────── */

function Btn({ children, onClick, primary, disabled }: { children: ReactNode; onClick: () => void; primary?: boolean; disabled?: boolean }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="h-12 flex-1 rounded-[14px] text-[15px] font-bold disabled:opacity-60"
      style={primary ? { background: "var(--brand)", color: "white" } : { background: "color-mix(in srgb, var(--brand) 10%, white)", color: "var(--brand)" }}
    >
      {children}
    </button>
  );
}

function Spinner({ size = 28, light = false }: { size?: number; light?: boolean }) {
  return (
    <span
      role="progressbar"
      aria-label="로딩 중"
      className={`inline-block animate-spin rounded-full border-[3px] ${light ? "border-white/40 border-t-white" : "border-black/10 border-t-black/50"}`}
      style={{ width: size, height: size }}
    />
  );
}

function Bar({ title, onBack }: { title: string; onBack?: () => void }) {
  return (
    <div className="flex h-12 shrink-0 items-center gap-2 border-b border-black/10 bg-white px-3">
      {onBack && (
        <button onClick={onBack} className="px-2 text-[15px] text-[var(--brand)]">
          ‹ 뒤로
        </button>
      )}
      <span className="text-[17px] font-semibold">{title}</span>
    </div>
  );
}

/** 브라우저 기본 대화상자 같은 확인창 */
function Confirm({ text, onOk, onCancel }: { text: string; onOk: () => void; onCancel: () => void }) {
  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/40 px-10">
      <div className="w-full rounded-xl bg-white p-5 text-center shadow-xl">
        <div className="text-[15px]">{text}</div>
        <div className="mt-5 flex gap-2 text-[15px]">
          <button onClick={onCancel} className="flex-1 rounded-lg border border-black/15 py-2">
            취소
          </button>
          <button onClick={onOk} className="flex-1 rounded-lg bg-[var(--brand)] py-2 text-white">
            확인
          </button>
        </div>
      </div>
    </div>
  );
}

function Screen({ children, title, bg = BG }: { children: ReactNode; title?: string; bg?: string }) {
  return (
    <ScreenRoot>
      <StatusBar />
      {title && <Bar title={title} />}
      <div className="relative flex min-h-0 flex-1 flex-col" style={{ background: bg }}>
        {children}
      </div>
      <HomeIndicator />
    </ScreenRoot>
  );
}

const ROWS = ["모퉁이카페 역삼점 -6,500원", "월급 +3,200,000원", "한빛마트 -42,800원", "김하늘 -30,000원", "골목편의점 -3,200원", "무비플러스 -17,000원"];

function List({ items = ROWS }: { items?: string[] }) {
  return (
    <div className="space-y-2 p-4">
      {items.map((r) => (
        <div key={r} className="rounded-lg bg-white px-4 py-4 text-[15px]">
          {r}
        </div>
      ))}
    </div>
  );
}

/* ───────────── 화면 40개 ───────────── */

function RollingSlop() {
  const [v, setV] = useState(1284500);
  return (
    <Screen>
      <div className="flex flex-1 flex-col items-center justify-center px-6">
        <div className="text-[15px] text-black/50">총 자산</div>
        <div className="mt-2 text-[40px] font-extrabold">{won(v)}</div>
        <div className="mt-10 grid w-full grid-cols-2 gap-2">
          <Btn primary onClick={() => setV((x) => x + 1000)}>+1,000</Btn>
          <Btn onClick={() => setV((x) => Math.max(0, x - 50000))}>−50,000</Btn>
          <Btn onClick={() => setV((x) => x + 12345)}>+12,345</Btn>
          <Btn onClick={() => setV(Math.floor(Math.random() * 99_999_999))}>랜덤</Btn>
        </div>
      </div>
    </Screen>
  );
}

function SlideSlop() {
  const [step, setStep] = useState<"idle" | "confirm" | "busy" | "done">("idle");
  useEffect(() => {
    if (step !== "busy") return;
    const t = setTimeout(() => setStep("done"), 900);
    return () => clearTimeout(t);
  }, [step]);
  return (
    <Screen>
      <div className="flex flex-1 flex-col px-5 pb-12">
        <div className="mt-16 rounded-[24px] bg-white p-6 text-center">
          <div className="text-[15px] text-black/50">결제 금액</div>
          <div className="mt-1 text-[32px] font-extrabold">12,900원</div>
          <div className="mt-1 text-[14px] text-black/40">Tactile 커피 · 아이스 라떼 외 1</div>
        </div>
        <div className="flex-1" />
        {step === "done" ? (
          <button onClick={() => setStep("idle")} className="h-14 rounded-[14px] bg-black/5 text-[15px]">
            결제 완료 (다시 해보기)
          </button>
        ) : (
          <div className="flex">
            <Btn primary disabled={step === "busy"} onClick={() => setStep("confirm")}>
              {step === "busy" ? "처리 중..." : "결제하기"}
            </Btn>
          </div>
        )}
      </div>
      {step === "confirm" && <Confirm text="12,900원을 결제하시겠습니까?" onOk={() => setStep("busy")} onCancel={() => setStep("idle")} />}
    </Screen>
  );
}

function SheetSlop() {
  const [open, setOpen] = useState(false);
  return (
    <Screen>
      <List />
      <div className="absolute inset-x-5 bottom-10 flex">
        <Btn primary onClick={() => setOpen(true)}>옵션 보기</Btn>
      </div>
      {open && <div className="absolute inset-0 z-40 bg-black/40" onClick={() => setOpen(false)} />}
      <div
        className="absolute inset-x-0 bottom-0 z-50 h-1/2 rounded-t-xl bg-white p-5"
        style={{ transform: open ? "translateY(0)" : "translateY(100%)", transition: "transform 250ms linear" }}
      >
        <div className="flex items-center justify-between">
          <span className="text-[17px] font-bold">옵션</span>
          <button onClick={() => setOpen(false)} className="text-[20px] text-black/40" aria-label="닫기">
            ✕
          </button>
        </div>
        {["배송 옵션", "결제 수단", "쿠폰", "요청 사항"].map((x) => (
          <div key={x} className="border-b border-black/5 py-3 text-[15px]">
            {x}
          </div>
        ))}
      </div>
    </Screen>
  );
}

function useLoading(ms = 1400) {
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setLoading(false), ms);
    return () => clearTimeout(t);
  }, [ms]);
  return [loading, setLoading] as const;
}

function HeaderSlop() {
  const [loading] = useLoading();
  return (
    <Screen title="내 자산">
      {loading ? (
        <div className="flex flex-1 items-center justify-center">
          <Spinner />
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto">
          <List items={[...ROWS, ...ROWS].map((r, i) => `${r} · ${i + 1}`)} />
        </div>
      )}
    </Screen>
  );
}

function HeroSlop() {
  const [open, setOpen] = useState<string | null>(null);
  if (open)
    return (
      <ScreenRoot>
        <StatusBar />
        <Bar title="거래 상세" onBack={() => setOpen(null)} />
        <div className="flex-1 bg-white p-6">
          <div className="text-[22px] font-bold">{open}</div>
          <div className="mt-4 text-[15px] text-black/50">거래 일시 · 오늘</div>
        </div>
        <HomeIndicator />
      </ScreenRoot>
    );
  return (
    <Screen title="최근 내역">
      <div className="space-y-2 p-4">
        {ROWS.map((r) => (
          <button key={r} onClick={() => setOpen(r)} className="block w-full rounded-lg bg-white px-4 py-4 text-left text-[15px]">
            {r}
          </button>
        ))}
      </div>
    </Screen>
  );
}

function SwipeSlop() {
  const [rows, setRows] = useState(["새 댓글이 달렸어요", "주문이 배송을 시작했어요", "이번 달 리포트가 도착했어요", "친구가 초대를 수락했어요", "포인트 500P 적립"]);
  return (
    <Screen title="알림">
      <div className="space-y-2 p-4">
        {rows.map((r) => (
          <div key={r} className="flex items-center gap-2 rounded-lg bg-white px-4 py-3 text-[15px]">
            <span className="flex-1">{r}</span>
            <button className="rounded bg-black/5 px-2 py-1 text-[13px]">보관</button>
            <button onClick={() => setRows((x) => x.filter((y) => y !== r))} className="rounded bg-red-500 px-2 py-1 text-[13px] text-white">
              삭제
            </button>
          </div>
        ))}
      </div>
    </Screen>
  );
}

function MorphSlop() {
  const [busy, setBusy] = useState(false);
  const [requests, setRequests] = useState(0);
  const [done, setDone] = useState(false);
  return (
    <Screen>
      <div className="flex flex-1 flex-col justify-end px-5 pb-12">
        <div className="mb-4 text-center text-[14px] text-black/50">
          결제 요청 {requests}번 보냄{requests > 1 ? " — 중복 결제!" : ""}
        </div>
        <button
          onClick={() => {
            setRequests((n) => n + 1);
            setBusy(true);
            setDone(false);
            setTimeout(() => {
              setBusy(false);
              setDone(true);
            }, 1500);
          }}
          className="flex h-14 items-center justify-center gap-2 rounded-[14px] text-[16px] font-bold text-white"
          style={{ background: "var(--brand)" }}
        >
          {busy ? (
            <>
              <Spinner size={18} light /> 처리 중...
            </>
          ) : done ? (
            "완료"
          ) : (
            "결제하기"
          )}
        </button>
      </div>
    </Screen>
  );
}

function ToggleSlop() {
  const [on, setOn] = useState([true, false, true]);
  return (
    <Screen title="알림 설정">
      <div className="m-4 divide-y divide-black/5 rounded-lg bg-white">
        {["푸시 알림", "마케팅 수신", "야간 방해 금지"].map((label, i) => (
          <label key={label} className="flex items-center justify-between px-4 py-4 text-[15px]">
            {label}
            <button
              role="switch"
              aria-checked={on[i]}
              onClick={() => setOn((x) => x.map((v, j) => (j === i ? !v : v)))}
              className="relative h-7 w-12 rounded-full"
              style={{ background: on[i] ? "var(--brand)" : "#D1D6DB", transition: "background 200ms linear" }}
            >
              <span className="absolute top-1 size-5 rounded-full bg-white" style={{ left: on[i] ? 24 : 4, transition: "left 200ms linear" }} />
            </button>
          </label>
        ))}
      </div>
    </Screen>
  );
}

function RefreshSlop() {
  const [loading, setLoading] = useState(false);
  return (
    <Screen title="피드">
      <div className="flex justify-end px-4 pt-3">
        <button
          onClick={() => {
            setLoading(true);
            setTimeout(() => setLoading(false), 1200);
          }}
          className="rounded bg-white px-3 py-1.5 text-[14px]"
        >
          ⟳ 새로고침
        </button>
      </div>
      {loading ? (
        <div className="flex flex-1 items-center justify-center">
          <Spinner />
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto">
          <List items={["오늘의 소식", "이번 주 인기 글", "새로 올라온 사진", "추천 이벤트", "공지사항"]} />
        </div>
      )}
    </Screen>
  );
}

function KeypadSlop() {
  const [pin, setPin] = useState("");
  const [error, setError] = useState(false);
  const press = (d: string) => {
    setError(false);
    const next = (pin + d).slice(0, 6);
    if (next.length === 6) {
      if (next !== "123456") {
        setError(true);
        setPin("");
      } else setPin(next);
    } else setPin(next);
  };
  return (
    <Screen bg="white">
      <div className="flex flex-1 flex-col items-center px-6 pt-14">
        <div className="text-[18px] font-semibold">비밀번호를 입력하세요</div>
        <input readOnly value={pin} type="password" className="mt-6 w-48 border-b border-black/30 py-2 text-center text-[22px] tracking-[0.4em] outline-none" />
        {error && <div className="mt-3 text-[14px] text-red-500">비밀번호가 틀렸습니다.</div>}
        {pin === "123456" && <div className="mt-3 text-[14px] text-black/60">확인되었습니다.</div>}
      </div>
      <div className="grid grid-cols-3 border-t border-black/10">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"].map((k, i) => (
          <button
            key={i}
            disabled={!k}
            onClick={() => (k === "⌫" ? setPin((p) => p.slice(0, -1)) : press(k))}
            className="h-16 border-b border-r border-black/5 text-[22px]"
          >
            {k}
          </button>
        ))}
      </div>
      <div className="h-8" />
    </Screen>
  );
}

function SliderSlop() {
  const [v, setV] = useState(40);
  const [n, setN] = useState(2);
  return (
    <Screen title="필터">
      <div className="m-4 space-y-6 rounded-lg bg-white p-5 text-[15px]">
        <div>
          <div className="mb-2">최대 가격: {v}만원</div>
          <input type="range" min={0} max={100} value={v} onChange={(e) => setV(Number(e.target.value))} className="w-full" />
        </div>
        <div>
          <div className="mb-2">인원</div>
          <input type="number" min={1} max={10} value={n} onChange={(e) => setN(Number(e.target.value))} className="w-24 rounded border border-black/20 px-2 py-1" />
        </div>
      </div>
    </Screen>
  );
}

const SERIES = [12, 18, 15, 22, 30, 26, 34, 29, 41, 38, 45, 52];

function ChartSlop() {
  const max = Math.max(...SERIES);
  const pts = SERIES.map((y, i) => `${(i / (SERIES.length - 1)) * 300},${120 - (y / max) * 110}`).join(" ");
  return (
    <Screen title="걸음 수">
      <div className="m-4 rounded-lg bg-white p-4">
        <div className="text-[28px] font-bold">52,000</div>
        <svg viewBox="0 0 300 120" className="mt-3 w-full">
          <polyline points={pts} fill="none" stroke="var(--brand)" strokeWidth="2" />
        </svg>
        <table className="mt-4 w-full text-[12px] text-black/50">
          <tbody>
            <tr>
              {SERIES.slice(-6).map((y, i) => (
                <td key={i}>{y}k</td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </Screen>
  );
}

function ConfettiSlop() {
  const [n, setN] = useState(6);
  return (
    <Screen title="오늘의 습관">
      <div className="flex flex-1 flex-col items-center justify-center px-6">
        <div className="text-[44px] font-extrabold">{n} / 8</div>
        <div className="mt-1 text-[15px] text-black/50">물 마시기</div>
        {n >= 8 && <div className="mt-4 text-[15px] text-black/70">목표를 달성했습니다.</div>}
        <div className="mt-10 flex w-full">
          <Btn primary onClick={() => setN((x) => (x >= 8 ? 6 : x + 1))}>{n >= 8 ? "다시 해보기" : "물 한 잔 마시기"}</Btn>
        </div>
      </div>
    </Screen>
  );
}

const PEOPLE = ["지민, 27 · 성수동", "현우, 29 · 망원동", "서연, 25 · 연남동", "도윤, 31 · 합정동"];

function DeckSlop() {
  const [i, setI] = useState(0);
  const p = PEOPLE[i % PEOPLE.length];
  return (
    <Screen title="탐색">
      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-1 items-end rounded-xl bg-gradient-to-b from-black/10 to-black/40 p-5 text-[22px] font-bold text-white">{p}</div>
        <div className="mt-4 flex gap-2">
          <Btn onClick={() => setI((x) => x + 1)}>패스</Btn>
          <Btn primary onClick={() => setI((x) => x + 1)}>좋아요</Btn>
        </div>
      </div>
    </Screen>
  );
}

function MenuSlop() {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <Screen title="채팅">
      <div className="space-y-3 p-4">
        {["오늘 저녁 7시 어때요?", "좋아요! 어디서 볼까요?", "성수역 3번 출구 앞에서 봐요"].map((m, i) => (
          <div key={m} className={`relative flex items-center gap-1 ${i % 2 ? "justify-end" : ""}`}>
            <div className={`rounded-2xl px-4 py-2.5 text-[15px] ${i % 2 ? "bg-[var(--brand)] text-white" : "bg-white"}`}>{m}</div>
            <button onClick={() => setOpen(open === i ? null : i)} className="px-1 text-black/40" aria-label="더보기">
              ⋯
            </button>
            {open === i && (
              <div className="absolute right-0 top-full z-10 mt-1 w-32 rounded border border-black/10 bg-white text-[14px] shadow">
                {["답장", "복사", "삭제"].map((x) => (
                  <button key={x} onClick={() => setOpen(null)} className="block w-full px-3 py-2 text-left hover:bg-black/5">
                    {x}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </Screen>
  );
}

function PillSlop() {
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  return (
    <Screen title="주문">
      <List items={["아이스 라떼 x1", "크루아상 x2"]} />
      <div className="absolute inset-x-5 bottom-10 flex">
        <Btn
          primary
          onClick={() => {
            setState("busy");
            setTimeout(() => setState("done"), 2500);
          }}
        >
          주문하기
        </Btn>
      </div>
      {state === "busy" && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-black/50 text-[15px] text-white">
          <Spinner light />
          배달 준비 중입니다...
        </div>
      )}
      {state === "done" && (
        <button onClick={() => setState("idle")} className="absolute inset-x-0 top-0 z-50 bg-black/80 py-3 text-[14px] text-white">
          배달이 시작되었습니다. (닫기)
        </button>
      )}
    </Screen>
  );
}

function FabSlop() {
  return (
    <Screen title="메모">
      <div className="min-h-0 flex-1 overflow-y-auto">
        <List items={["장보기 목록", "회의 메모", "여행 준비물", "읽을 책", "아이디어", "운동 기록", "가계부"]} />
      </div>
      <button className="absolute bottom-10 right-5 size-14 rounded-full text-[22px] text-white shadow" style={{ background: "var(--brand)" }} aria-label="새 메모">
        ✎
      </button>
    </Screen>
  );
}

function SkeletonSlop() {
  const [loading, setLoading] = useLoading(1600);
  return (
    <Screen title="추천">
      <div className="flex justify-end px-4 pt-3">
        <button
          onClick={() => {
            setLoading(true);
            setTimeout(() => setLoading(false), 1600);
          }}
          className="rounded bg-white px-3 py-1.5 text-[14px]"
        >
          새로고침
        </button>
      </div>
      {loading ? (
        <div className="flex flex-1 items-center justify-center">
          <Spinner />
        </div>
      ) : (
        <div className="space-y-3 p-4">
          {["주말에 가기 좋은 카페 5곳", "겨울 캠핑 준비물 체크리스트", "10분 아침 스트레칭"].map((t) => (
            <div key={t} className="rounded-lg bg-white p-4">
              <div className="h-28 rounded bg-black/10" />
              <div className="mt-3 text-[15px] font-semibold">{t}</div>
            </div>
          ))}
        </div>
      )}
    </Screen>
  );
}

function TransformSlop() {
  const [open, setOpen] = useState(false);
  if (open)
    return (
      <ScreenRoot>
        <StatusBar />
        <Bar title="검색" onBack={() => setOpen(false)} />
        <div className="flex-1 bg-white p-4">
          <input autoFocus placeholder="검색어를 입력하세요" className="w-full rounded border border-black/20 px-3 py-2 text-[15px] outline-none" />
          <div className="mt-4 text-[14px] text-black/40">최근 검색어 없음</div>
        </div>
        <HomeIndicator />
      </ScreenRoot>
    );
  return (
    <Screen title="홈">
      <button onClick={() => setOpen(true)} className="m-4 rounded border border-black/15 bg-white px-3 py-2.5 text-left text-[15px] text-black/40">
        검색
      </button>
      <List items={["오늘의 추천", "인기 상품", "새로 나온 메뉴"]} />
    </Screen>
  );
}

const MENU = ["추천", "커피", "음료", "디저트", "푸드"];

function StickySlop() {
  const box = useRef<HTMLDivElement>(null);
  return (
    <Screen title="메뉴">
      <div className="flex shrink-0 gap-4 border-b border-black/10 bg-white px-4 text-[15px]">
        {MENU.map((m, i) => (
          <button
            key={m}
            onClick={() => {
              const el = box.current?.querySelector<HTMLElement>(`[data-sec="${i}"]`);
              if (el && box.current) box.current.scrollTop = el.offsetTop - box.current.offsetTop;
            }}
            className={`py-3 ${i === 0 ? "border-b-2 border-[var(--brand)] font-bold" : "text-black/50"}`}
          >
            {m}
          </button>
        ))}
      </div>
      <div ref={box} className="relative min-h-0 flex-1 overflow-y-auto">
        {MENU.map((m, i) => (
          <div key={m} data-sec={i} className="p-4">
            <div className="mb-2 text-[17px] font-bold">{m}</div>
            {[1, 2, 3].map((n) => (
              <div key={n} className="mb-2 rounded-lg bg-white px-4 py-4 text-[15px]">
                {m} 메뉴 {n}
              </div>
            ))}
          </div>
        ))}
      </div>
    </Screen>
  );
}

function ZoomSlop() {
  return (
    <Screen title="사진" bg="black">
      <div className="flex flex-1 items-center justify-center">
        <div className="aspect-[4/3] w-full bg-gradient-to-br from-amber-200 via-rose-300 to-indigo-400" role="img" aria-label="사진" />
      </div>
    </Screen>
  );
}

function BentoSlop() {
  return (
    <Screen title="Tactile 소개">
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
        {["스프링 물리", "햅틱 동기화", "제스처", "접근성", "한 줄 설치", "AI 에이전트 규칙"].map((t) => (
          <div key={t} className="rounded-lg bg-white p-5">
            <div className="text-[17px] font-bold">{t}</div>
            <div className="mt-1 text-[14px] text-black/50">설명 텍스트가 들어갑니다.</div>
          </div>
        ))}
      </div>
    </Screen>
  );
}

function ParallaxSlop() {
  return (
    <Screen title="여행지">
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
        {["제주", "강릉", "부산", "여수", "경주", "속초"].map((t, i) => (
          <div key={t} className="flex h-40 items-end rounded-lg p-4 text-[22px] font-bold text-white" style={{ background: `hsl(${i * 50 + 180} 50% 50%)` }}>
            {t}
          </div>
        ))}
      </div>
    </Screen>
  );
}

function ModalSlop() {
  const [open, setOpen] = useState(false);
  return (
    <Screen title="내 정보">
      <div className="m-4 rounded-lg bg-white p-5 text-[15px]">
        <div className="text-[18px] font-bold">김하늘</div>
        <div className="mt-1 text-black/50">me@example.com</div>
      </div>
      <div className="mx-4 flex">
        <Btn primary onClick={() => setOpen(true)}>프로필 편집</Btn>
      </div>
      <div className="absolute inset-0 z-50 flex flex-col bg-white" style={{ transform: open ? "translateY(0)" : "translateY(100%)", transition: "transform 300ms linear" }}>
        <div className="flex h-12 items-center justify-between border-b border-black/10 px-4">
          <span className="text-[17px] font-semibold">프로필 편집</span>
          <button onClick={() => setOpen(false)} aria-label="닫기" className="text-[20px] text-black/40">
            ✕
          </button>
        </div>
        <div className="space-y-3 p-4">
          <input defaultValue="김하늘" className="w-full rounded border border-black/20 px-3 py-2 text-[15px]" />
          <input defaultValue="me@example.com" className="w-full rounded border border-black/20 px-3 py-2 text-[15px]" />
        </div>
      </div>
    </Screen>
  );
}

/* ───────────── 목록 ───────────── */

function FilterSlop() {
  const all = [
    ["모퉁이카페", "먹을거리"],
    ["한빛서점", "책"],
    ["초록공원", "조용한 곳"],
    ["골목빵집", "먹을거리"],
  ];
  const [pick, setPick] = useState("전체");
  const [loading, setLoading] = useState(false);
  return (
    <Screen title="가까운 곳">
      <div className="p-4">
        <select
          aria-label="분류"
          value={pick}
          onChange={(e) => {
            setPick(e.target.value);
            setLoading(true);
            setTimeout(() => setLoading(false), 800);
          }}
          className="h-11 w-full rounded border border-black/20 bg-white px-3 text-[15px]"
        >
          {["전체", "먹을거리", "책", "조용한 곳"].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </div>
      {loading ? (
        <div className="grid flex-1 place-items-center">
          <Spinner />
        </div>
      ) : (
        <List items={all.filter((x) => pick === "전체" || x[1] === pick).map((x) => x[0])} />
      )}
    </Screen>
  );
}

function WheelSlop() {
  return (
    <Screen title="약속 시간">
      <div className="space-y-3 p-5 text-[15px]">
        <label className="block">
          날짜 (예: 2026-12-25)
          <input placeholder="YYYY-MM-DD" className="mt-1 h-11 w-full rounded border border-black/20 bg-white px-3" />
        </label>
        <label className="block">
          시간 (예: 14:30)
          <input placeholder="HH:MM" className="mt-1 h-11 w-full rounded border border-black/20 bg-white px-3" />
        </label>
        <div className="flex pt-2">
          <Btn primary onClick={() => {}}>
            확인
          </Btn>
        </div>
      </div>
    </Screen>
  );
}

function LikeSlop() {
  const [liked, setLiked] = useState(false);
  return (
    <Screen title="게시물">
      <div className="p-4">
        <div className="grid h-[340px] place-items-center bg-gradient-to-b from-[#FFB86B] to-[#FF6B6B] text-[90px]">🌅</div>
        <button onClick={() => setLiked(!liked)} className="mt-2 text-[14px]">
          {liked ? "♥" : "♡"} 좋아요 {liked ? 129 : 128}
        </button>
      </div>
    </Screen>
  );
}

function CoachSlop() {
  const [open, setOpen] = useState(true);
  return (
    <>
      <Screen title="오늘 뭐 먹지">
        <List items={["🔍 요리 찾기", "🍲 따뜻한 된장찌개", "➕ 내 요리 적기"]} />
      </Screen>
      {open && (
        <Confirm
          text="사용 방법: 위쪽 칸으로 요리를 찾고, 가운데 카드로 추천을 보고, 오른쪽 아래 더하기로 내 요리를 적을 수 있습니다. 카드를 누르면 만드는 법이 나옵니다."
          onOk={() => setOpen(false)}
          onCancel={() => setOpen(false)}
        />
      )}
    </>
  );
}

function IntroSlop() {
  const [i, setI] = useState(0);
  const pages = ["하루 한 줄이면 충분해요", "지난 날이 한눈에", "나만 볼 수 있어요"];
  if (i === pages.length) {
    return (
      <Screen title="홈">
        <List items={["반가워요!"]} />
      </Screen>
    );
  }
  return (
    <Screen bg="#fff">
      <div className="flex flex-1 flex-col items-center justify-center p-6">
        <div className="text-[20px] font-bold">{pages[i]}</div>
        <p className="mt-2 text-center text-[14px] text-black/60">저희 앱은 다양한 기능을 제공합니다. 지금 바로 시작해 보세요.</p>
        <div className="mt-10 flex w-full">
          <Btn primary onClick={() => setI(i + 1)}>
            다음
          </Btn>
        </div>
      </div>
    </Screen>
  );
}

const NO_HAPTIC = { rule: "R3", text: "어떤 순간에도 햅틱이 없어 손끝으로는 아무 일도 일어나지 않는다" };

function ReorderSlop() {
  const [rows, setRows] = useState(["물 한 잔 마시기", "책 10쪽 읽기", "30분 걷기", "장 보러 가기", "내일 할 일 적기"]);
  const swap = (i: number, j: number) =>
    setRows((x) => {
      const next = [...x];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  return (
    <Screen title="오늘 할 일">
      <div className="space-y-2 p-4">
        {rows.map((r, i) => (
          <div key={r} className="flex items-center gap-1 rounded-lg bg-white px-4 py-3 text-[15px]">
            <span className="flex-1">{r}</span>
            <button aria-label={`${r} 위로`} disabled={i === 0} onClick={() => swap(i, i - 1)} className="rounded bg-black/5 px-2 py-1 text-[13px] disabled:opacity-30">
              ▲
            </button>
            <button aria-label={`${r} 아래로`} disabled={i === rows.length - 1} onClick={() => swap(i, i + 1)} className="rounded bg-black/5 px-2 py-1 text-[13px] disabled:opacity-30">
              ▼
            </button>
          </div>
        ))}
      </div>
    </Screen>
  );
}

function UndoSlop() {
  const [rows, setRows] = useState(["장보기 목록", "여행 준비물", "읽고 싶은 책", "선물 아이디어"]);
  const [ask, setAsk] = useState<string | null>(null);
  return (
    <>
      <Screen title="메모">
        <div className="space-y-2 p-4">
          {rows.map((r) => (
            <div key={r} className="flex items-center rounded-lg bg-white px-4 py-3 text-[15px]">
              <span className="flex-1">{r}</span>
              <button onClick={() => setAsk(r)} className="rounded bg-red-500 px-2 py-1 text-[13px] text-white">
                삭제
              </button>
            </div>
          ))}
        </div>
      </Screen>
      {ask && (
        <Confirm
          text="정말 삭제하시겠습니까? 되돌릴 수 없습니다."
          onCancel={() => setAsk(null)}
          onOk={() => {
            setRows((x) => x.filter((y) => y !== ask));
            setAsk(null);
          }}
        />
      )}
    </>
  );
}

function ExpandSlop() {
  const [open, setOpen] = useState<number | null>(null);
  const faq = [
    ["배송은 얼마나 걸리나요?", "보통 주문한 다음 날부터 이틀 안에 도착해요."],
    ["바꾸거나 돌려보낼 수 있나요?", "받은 날부터 7일 안에 신청하면 돼요."],
    ["영수증은 어디서 보나요?", "주문 내역에서 주문을 누르면 아래쪽에 있어요."],
  ];
  if (open !== null) {
    return (
      <Screen>
        <Bar title="답변" onBack={() => setOpen(null)} />
        <div className="p-5 text-[15px]">
          <b>{faq[open][0]}</b>
          <p className="mt-3">{faq[open][1]}</p>
        </div>
      </Screen>
    );
  }
  return (
    <Screen title="자주 묻는 질문">
      <div className="space-y-2 p-4">
        {faq.map(([q], i) => (
          <button key={q} onClick={() => setOpen(i)} className="block w-full rounded-lg bg-white px-4 py-3 text-left text-[15px]">
            {q}
          </button>
        ))}
      </div>
    </Screen>
  );
}

function ShakeSlop() {
  const [value, setValue] = useState("");
  const [state, setState] = useState<"idle" | "wrong" | "ok">("idle");
  return (
    <>
      <Screen title="모임 만들기">
        <div className="p-5">
          <input value={value} onChange={(e) => setValue(e.target.value)} aria-label="모임 이름" placeholder="모임 이름" className="h-11 w-full rounded border border-black/20 px-3 text-[15px]" />
          <div className="mt-5 flex">
            <Btn primary onClick={() => setState(value.trim().length >= 2 ? "ok" : "wrong")}>
              만들기
            </Btn>
          </div>
        </div>
      </Screen>
      {state !== "idle" && <Confirm text={state === "ok" ? "완료되었습니다." : "입력값이 올바르지 않습니다."} onOk={() => setState("idle")} onCancel={() => setState("idle")} />}
    </>
  );
}

function CarouselSlop() {
  const [i, setI] = useState(0);
  const photos = [
    ["🌊", "바다가 보이는 방", "#4DABF7"],
    ["🌲", "숲속 작은 집", "#51CF66"],
    ["🌌", "별이 쏟아지는 밤", "#5C4DFF"],
  ];
  return (
    <Screen title="숙소">
      <div className="p-4">
        <div className="grid h-[320px] place-items-center text-white" style={{ background: photos[i][2] }}>
          <div className="text-center">
            <div className="text-[64px]">{photos[i][0]}</div>
            {photos[i][1]}
          </div>
        </div>
        <div className="mt-3 flex items-center gap-2">
          <Btn onClick={() => setI((i + photos.length - 1) % photos.length)}>이전</Btn>
          <span className="text-[14px]">
            {i + 1}/{photos.length}
          </span>
          <Btn onClick={() => setI((i + 1) % photos.length)}>다음</Btn>
        </div>
      </div>
    </Screen>
  );
}

function GooeySlop() {
  const periods = ["오늘", "이번 주", "이번 달"];
  const steps = ["8,240보", "52,310보", "214,900보"];
  const [tab, setTab] = useState(0);
  return (
    <Screen title="걸음 수">
      <div className="p-4">
        <div className="flex rounded bg-black/5 p-1">
          {periods.map((p, i) => (
            <button
              key={p}
              onClick={() => setTab(i)}
              className="h-9 flex-1 rounded text-[14px]"
              style={i === tab ? { background: "white", fontWeight: 700 } : { color: "rgba(0,0,0,0.5)" }}
            >
              {p}
            </button>
          ))}
        </div>
        <div className="mt-4 rounded-xl bg-white p-5">
          <div className="text-[14px] text-black/50">{periods[tab]} 걸음</div>
          <div className="mt-1 text-[30px] font-bold">{steps[tab]}</div>
        </div>
      </div>
    </Screen>
  );
}

function FanSlop() {
  const cards = ["파랑 카드", "민트 카드", "코랄 카드", "보라 카드", "노랑 카드"];
  const [picked, setPicked] = useState(2);
  const [open, setOpen] = useState(false);
  return (
    <Screen title="결제 카드">
      <div className="p-4">
        <p className="pb-3 text-[15px] text-black/50">{cards[picked]}로 결제해요</p>
        <button onClick={() => setOpen(!open)} className="h-12 w-full rounded bg-black/5 text-[15px] font-bold">
          {cards[picked]} ▾
        </button>
        {open && (
          <div className="mt-2 overflow-hidden rounded bg-white">
            {cards.map((c, i) => (
              <button
                key={c}
                onClick={() => {
                  setPicked(i);
                  setOpen(false);
                }}
                className="block h-12 w-full px-4 text-left text-[15px]"
                style={i === picked ? { fontWeight: 700 } : { color: "rgba(0,0,0,0.6)" }}
              >
                {c}
              </button>
            ))}
          </div>
        )}
      </div>
    </Screen>
  );
}

export const SLOP: Partial<Record<ItemId, Slop>> = {
  "reorder-list": {
    Screen: ReorderSlop,
    issues: [
      { rule: "R4", text: "한 칸씩 화살표를 눌러야 해서 맨 아래 것을 맨 위로 올리려면 네 번 눌러야 한다" },
      { rule: "R1", text: "두 줄이 순간 바뀌어 무엇이 움직였는지 알기 어렵다" },
      NO_HAPTIC,
    ],
  },
  "undo-snackbar": {
    Screen: UndoSlop,
    issues: [
      { rule: "R4", text: "지울 때마다 확인 창이 막아선다. 습관적으로 확인을 눌러 실수는 그대로 일어난다" },
      { rule: "R1", text: "지운 뒤에는 되돌릴 방법이 없다" },
      NO_HAPTIC,
    ],
  },
  "expandable-tile": {
    Screen: ExpandSlop,
    issues: [
      { rule: "R1", text: "한 줄짜리 답을 보려고 화면이 통째로 바뀌어 보던 목록을 잃는다" },
      { rule: "R4", text: "질문을 하나씩 볼 때마다 들어갔다 나와야 한다" },
      NO_HAPTIC,
    ],
  },
  "shake-field": {
    Screen: ShakeSlop,
    issues: [
      { rule: "R1", text: "'입력값이 올바르지 않습니다'만 뜨고 어디를 어떻게 고칠지 알려 주지 않는다" },
      { rule: "R4", text: "창을 닫고 잘못된 칸을 직접 찾아야 한다" },
      NO_HAPTIC,
    ],
  },
  "snap-carousel": {
    Screen: CarouselSlop,
    issues: [
      { rule: "R4", text: "손으로 넘길 수 없고 이전·다음 버튼을 눌러야 한다" },
      { rule: "R1", text: "사진이 순간 바뀌고, 다음에 무엇이 있는지 보이지 않는다" },
      NO_HAPTIC,
    ],
  },
  "filter-chips": {
    Screen: FilterSlop,
    issues: [
      { rule: "R4", text: "목록 상자를 열고 골라야 해서 두 번 눌러야 하고, 하나밖에 못 고른다" },
      { rule: "R2", text: "고를 때마다 화면이 비고 가운데에서 동그라미만 돈다" },
      NO_HAPTIC,
    ],
  },
  "wheel-picker": {
    Screen: WheelSlop,
    issues: [
      { rule: "R4", text: "정해진 꼴에 맞춰 글자판으로 직접 쳐야 해서 틀리기 쉽다" },
      { rule: "R1", text: "고를 수 있는 시간이 무엇인지 보이지 않는다" },
      NO_HAPTIC,
    ],
  },
  "double-tap-like": {
    Screen: LikeSlop,
    issues: [
      { rule: "R4", text: "커다란 사진을 두고 작은 하트 글자를 정확히 눌러야 한다" },
      { rule: "R1", text: "글자만 순간 바뀌어 눌렸는지 놓치기 쉽다" },
      NO_HAPTIC,
    ],
  },
  "coach-mark": {
    Screen: CoachSlop,
    issues: [
      { rule: "R1", text: "긴 글로 한꺼번에 설명해 어디를 말하는지 화면과 이어지지 않는다" },
      { rule: "R4", text: "닫고 나면 방금 읽은 것을 떠올리며 직접 찾아야 한다" },
      NO_HAPTIC,
    ],
  },
  "gooey-segmented": {
    Screen: GooeySlop,
    issues: [
      { rule: "R1", text: "선택 표시가 순간이동해 어느 탭에서 어느 탭으로 갔는지 눈이 놓친다" },
      { rule: "R4", text: "손가락 아래에서 아무 반응이 없어 눌렸는지 알 수 없다" },
      NO_HAPTIC,
    ],
  },
  "fan-card-stack": {
    Screen: FanSlop,
    issues: [
      { rule: "R1", text: "카드가 목록으로 순간 바뀌어 어떤 카드가 어디 있었는지 눈이 놓친다" },
      { rule: "R6", text: "선택이 글자 굵기 하나로만 표시돼 바뀐 줄 모르고 지나친다" },
      NO_HAPTIC,
    ],
  },
  "onboarding-intro": {
    Screen: IntroSlop,
    issues: [
      { rule: "R4", text: "옆으로 넘길 수 없고 건너뛰기도 없어 끝까지 눌러야 한다" },
      { rule: "R1", text: "글자만 순간 바뀌고, 몇 장이 남았는지 알 수 없다" },
      NO_HAPTIC,
    ],
  },
  "rolling-counter": { Screen: RollingSlop, issues: [{ rule: "R1", text: "금액이 한 프레임에 바뀌어 얼마나 늘고 줄었는지 눈이 따라가지 못한다" }, NO_HAPTIC] },
  "slide-to-act": {
    Screen: SlideSlop,
    issues: [
      { rule: "R3", text: "확인 대화상자를 한 번 더 띄워 실수를 막는다 — 흐름이 끊기고 습관적으로 '확인'을 누르게 된다" },
      { rule: "R3", text: "결제가 확정되는 순간에도 진동이 없다" },
      { rule: "R5", text: "버튼 글자만 '처리 중...'으로 바뀐다" },
    ],
  },
  "snapping-sheet": {
    Screen: SheetSlop,
    issues: [
      { rule: "R2", text: "높이가 50% 하나뿐이고 끌어서 키우거나 내릴 수 없다. 닫으려면 ✕를 찾아야 한다" },
      { rule: "R4", text: "250ms 선형(linear)으로 올라와 기계적으로 보인다" },
      NO_HAPTIC,
    ],
  },
  "collapsing-sliver-header": {
    Screen: HeaderSlop,
    issues: [
      { rule: "T2", text: "작은 고정 제목뿐이라 화면에 들어왔을 때의 위계와 맥락이 없다" },
      { rule: "R5", text: "가운데 스피너만 돌고, 내용이 한꺼번에 튀어나온다" },
    ],
  },
  "hero-card": { Screen: HeroSlop, issues: [{ rule: "T1", text: "누르면 상세 화면으로 순간 이동해 어떤 카드가 열렸는지 시선이 끊긴다" }, { rule: "R4", text: "누를 때 눌림 반응이 없다" }, NO_HAPTIC] },
  "swipe-action-row": {
    Screen: SwipeSlop,
    issues: [
      { rule: "R4", text: "행마다 보관·삭제 버튼이 늘 떠 있어 목록이 어수선하다" },
      { rule: "R1", text: "삭제하면 행이 순간 사라져 무엇이 지워졌는지 알기 어렵다" },
      NO_HAPTIC,
    ],
  },
  "morphing-action-button": {
    Screen: MorphSlop,
    issues: [
      { rule: "R5", text: "로딩 중에도 버튼이 눌려 결제 요청이 여러 번 나간다 — 여러 번 눌러 보세요" },
      { rule: "R1", text: "'처리 중...' → '완료' 글자만 바뀌어 성공·실패의 차이가 없다" },
      NO_HAPTIC,
    ],
  },
  "spring-toggle": { Screen: ToggleSlop, issues: [{ rule: "R4", text: "200ms 선형 이동이라 스위치가 미끄러지듯 밋밋하다. 끌어서 넘길 수도 없다" }, NO_HAPTIC] },
  "rubber-band-refresh": {
    Screen: RefreshSlop,
    issues: [
      { rule: "R4", text: "당겨서 새로고침이 없어 오른쪽 위 버튼을 찾아 눌러야 한다" },
      { rule: "R5", text: "목록이 통째로 사라지고 스피너만 돈다" },
      NO_HAPTIC,
    ],
  },
  "tactile-keypad": {
    Screen: KeypadSlop,
    issues: [
      { rule: "R1", text: "틀리면 입력이 말없이 지워지고 빨간 글씨만 뜬다" },
      { rule: "R4", text: "키를 눌러도 들어가는 느낌이 없다" },
      NO_HAPTIC,
    ],
  },
  "haptic-slider": {
    Screen: SliderSlop,
    issues: [
      { rule: "R3", text: "기본 range 와 숫자 입력칸 — 눈금을 지나도, 끝에 닿아도 아무 느낌이 없다" },
      { rule: "R1", text: "끄는 동안 값이 손가락 아래에 보이지 않는다" },
    ],
  },
  "scrubbing-chart": {
    Screen: ChartSlop,
    issues: [
      { rule: "R1", text: "그림일 뿐 만져도 반응이 없다. 특정 날 값은 아래 작은 표에서 찾아야 한다" },
      { rule: "A1", text: "스크린리더는 선의 값을 읽을 방법이 없다" },
    ],
  },
  "confetti-burst": { Screen: ConfettiSlop, issues: [{ rule: "R1", text: "목표를 달성한 순간이 '목표를 달성했습니다' 한 줄로 끝난다" }, NO_HAPTIC] },
  "swipe-card-deck": {
    Screen: DeckSlop,
    issues: [
      { rule: "R4", text: "카드를 끌 수 없고 버튼만 있다" },
      { rule: "R1", text: "다음 카드가 순간 교체되어 넘겼다는 느낌이 없다" },
      NO_HAPTIC,
    ],
  },
  "context-menu": { Screen: MenuSlop, issues: [{ rule: "R1", text: "⋯ 버튼마다 작은 드롭다운이 붙는다. 길게 누르기에 반응하지 않는다" }, NO_HAPTIC] },
  "floating-pill": {
    Screen: PillSlop,
    issues: [
      { rule: "R5", text: "진행 중엔 화면 전체를 막는 스피너 — 아무것도 할 수 없다" },
      { rule: "R1", text: "완료 알림이 갑자기 나타나고 사라지지 않는다" },
      NO_HAPTIC,
    ],
  },
  "magnetic-fab": { Screen: FabSlop, issues: [{ rule: "R4", text: "오른쪽 아래에 고정돼 목록 마지막 항목을 가린다. 옮길 수 없다" }] },
  "skeleton-shimmer": { Screen: SkeletonSlop, issues: [{ rule: "R5", text: "가운데 스피너 → 내용이 한꺼번에 튀어나와 레이아웃이 출렁인다" }] },
  "container-transform": { Screen: TransformSlop, issues: [{ rule: "R1", text: "검색창을 누르면 다른 화면으로 순간 이동한다 — 방금 누른 것이 어디로 갔는지 끊긴다" }] },
  "sticky-tab-sync": {
    Screen: StickySlop,
    issues: [
      { rule: "R1", text: "탭을 누르면 순간 점프하고, 스크롤해도 선택 탭이 그대로다" },
      NO_HAPTIC,
    ],
  },
  "pinch-zoom": { Screen: ZoomSlop, issues: [{ rule: "R4", text: "확대가 안 된다. 사용자는 화면 전체 확대로 우회해야 한다" }] },
  "scrollytelling-bento": { Screen: BentoSlop, issues: [{ rule: "R1", text: "같은 모양 카드를 늘어놓은 긴 페이지 — 어디까지 읽었는지, 무엇이 중요한지 구분이 없다" }] },
  "parallax-card": { Screen: ParallaxSlop, issues: [{ rule: "R4", text: "스크롤해도 카드가 평평하게 지나가 깊이감이 없다" }] },
  "stacked-card-modal": {
    Screen: ModalSlop,
    issues: [
      { rule: "R2", text: "전체 화면을 덮는 모달 — 뒤 화면의 맥락이 사라지고 끌어 내려 닫을 수 없다" },
      { rule: "R4", text: "300ms 선형으로 올라온다" },
      NO_HAPTIC,
    ],
  },
};
