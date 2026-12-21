/**
 * 자동 시연: 폰 화면 위에 손가락 표시를 띄우고, 진짜 손짓과 같은 포인터 이벤트를 보내 기법을 대신 써 보인다.
 * 화면 부품은 사람이 만졌을 때와 똑같이 움직인다(따로 흉내 낸 영상이 아니다).
 *
 * 자리 고르기(sel): "@이름" 은 XRay 이름표(data-part), "css:…" 는 CSS, 나머지는 버튼의 이름이나 글자.
 * 끝에 "#n" 을 붙이면 n 번째(0부터), "#last" 는 마지막.
 */
export type Demo = (d: Driver) => Promise<void>;
export type DemoEnd = "done" | "stopped" | "missing";

class Stopped extends Error {}
class Missing extends Error {}

const ID = 9001;
const TAPPABLE = "button,a,input,textarea,label,[role],[aria-label]";
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

type Point = { x: number; y: number };
type Aim = Point & { el: HTMLElement; target: Element };
type DragOpt = {
  /** 누른 뒤 움직이기 전에 기다리는 시간 */
  hold?: number;
  ms?: number;
  /** 다 옮긴 뒤 떼기 전에 머무는 시간. 0 이면 휙 던진다 */
  rest?: number;
  /** 누르는 자리(0~1) */
  at?: [number, number];
};

/** 시연 동안 손가락이 눌린 것으로 치는 포인터는 브라우저가 모르는 번호라, 잡아 두기 요청을 조용히 넘긴다. */
function allowDemoPointers() {
  const p = Element.prototype;
  const { setPointerCapture: set, releasePointerCapture: release, hasPointerCapture: has } = p;
  p.setPointerCapture = function (id) {
    if (id < ID) set.call(this, id);
  };
  p.releasePointerCapture = function (id) {
    if (id < ID) release.call(this, id);
  };
  p.hasPointerCapture = function (id) {
    return id < ID ? has.call(this, id) : false;
  };
  return () => Object.assign(p, { setPointerCapture: set, releasePointerCapture: release, hasPointerCapture: has });
}

export class Driver {
  private dots: HTMLElement[] = [];
  private ring: HTMLElement;
  private at: Point;
  private pressed = new Map<number, { target: Element; p: Point }>();

  constructor(
    private root: HTMLElement,
    private signal: AbortSignal,
  ) {
    const el = (css: string) => {
      const d = document.createElement("div");
      d.dataset.demo = "";
      d.setAttribute("aria-hidden", "true");
      d.style.cssText = `position:absolute;left:0;top:0;pointer-events:none;${css}`;
      root.appendChild(d);
      return d;
    };
    this.ring = el("z-index:88;border-radius:20px;opacity:0;box-shadow:0 0 0 3px #3182F6,0 0 0 9px rgba(49,130,246,.28);transition:opacity .2s");
    for (let i = 0; i < 2; i++) {
      this.dots.push(
        el(
          "z-index:90;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;opacity:0;background:rgba(49,130,246,.38);border:2.5px solid #fff;box-shadow:0 2px 12px rgba(0,0,0,.4);transition:opacity .2s,scale .12s,background .12s;scale:1.15",
        ),
      );
    }
    this.at = { x: root.offsetWidth * 0.6, y: root.offsetHeight * 0.75 };
    this.put(0, this.at);
  }

  /* ── 자리 찾기 ── */

  /** 폰이 화면에 줄어든 배율 */
  private get k() {
    return this.root.getBoundingClientRect().width / this.root.offsetWidth || 1;
  }

  private box(el: Element) {
    const r = el.getBoundingClientRect();
    const o = this.root.getBoundingClientRect();
    const k = this.k;
    return { x: (r.left - o.left) / k, y: (r.top - o.top) / k, w: r.width / k, h: r.height / k };
  }

  find(sel: string): HTMLElement | null {
    const [, name, nth] = sel.match(/^(.*?)(?:#(\d+|last))?$/)!;
    const seen = (e: Element) => {
      const r = e.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && !e.closest("[data-demo]") && getComputedStyle(e).visibility !== "hidden";
    };
    const all = (css: string) => ([...this.root.querySelectorAll(css)] as HTMLElement[]).filter(seen);
    let hits: HTMLElement[];
    if (name.startsWith("@")) {
      hits = all(`[data-part="${name.slice(1)}"]`);
      // 이름표는 크기가 없고 안의 부품만 떠 있을 때
      if (!hits.length) hits = all(`[data-part="${name.slice(1)}"] *`);
    }
    else if (name.startsWith("css:")) hits = all(name.slice(4));
    else {
      const list = all(TAPPABLE);
      const text = (e: Element) => (e.textContent ?? "").replace(/\s+/g, " ").trim();
      const label = (e: Element) => e.getAttribute("aria-label") ?? "";
      const tries: ((e: HTMLElement) => boolean)[] = [(e) => label(e) === name || text(e) === name, (e) => label(e).includes(name), (e) => text(e).includes(name)];
      hits = [];
      for (const t of tries) if (!hits.length) hits = list.filter(t);
      // 겹겹이 걸리면 가장 안쪽 것
      hits = hits.filter((h) => !hits.some((x) => x !== h && h.contains(x)));
      if (!hits.length) hits = all("*").filter((e) => !e.children.length && text(e).includes(name));
    }
    return (nth === "last" ? hits.at(-1) : hits[Number(nth ?? 0)]) ?? null;
  }

  /** 나타날 때까지 기다린다 */
  async need(sel: string, ms = 3500): Promise<HTMLElement> {
    const until = performance.now() + ms;
    for (;;) {
      const el = this.find(sel);
      if (el) return el;
      if (performance.now() > until) throw new Missing(sel);
      await this.wait(80);
    }
  }

  /** 가려져 있으면 그 자리가 보이도록 안쪽 목록을 내린다 */
  private async reveal(el: HTMLElement) {
    for (let p = el.parentElement; p && p !== this.root; p = p.parentElement) {
      const cs = getComputedStyle(p);
      const v = /auto|scroll/.test(cs.overflowY) && p.scrollHeight > p.clientHeight + 1;
      const h = /auto|scroll/.test(cs.overflowX) && p.scrollWidth > p.clientWidth + 1;
      if (!v && !h) continue;
      const a = this.box(el);
      const b = this.box(p);
      if (v && (a.y < b.y + 70 || a.y + a.h > b.y + b.h - 110)) await this.slide(p, "scrollTop", p.scrollTop + a.y - b.y - Math.max(76, (b.h - a.h) * 0.38));
      if (h && (a.x < b.x || a.x + a.w > b.x + b.w)) await this.slide(p, "scrollLeft", p.scrollLeft + a.x - b.x - (b.w - a.w) / 2);
    }
  }

  private async slide(p: HTMLElement, key: "scrollTop" | "scrollLeft", to: number, ms = 480) {
    const from = p[key];
    const end = Math.max(0, Math.min(to, key === "scrollTop" ? p.scrollHeight - p.clientHeight : p.scrollWidth - p.clientWidth));
    if (Math.abs(end - from) < 2) return;
    await this.tween(ms, (t) => (p[key] = from + (end - from) * t));
  }

  private async aim(sel: string, fx = 0.5, fy = 0.5): Promise<Aim> {
    const el = await this.need(sel);
    await this.reveal(el);
    const spot = () => {
      const b = this.box(el);
      return { x: Math.min(this.root.offsetWidth - 6, Math.max(6, b.x + b.w * fx)), y: Math.min(this.root.offsetHeight - 6, Math.max(6, b.y + b.h * fy)) };
    };
    await this.glide(spot());
    const p = spot(); // 움직이는 부품이면 다시 잰다
    this.put(0, p);
    return { ...p, el, target: this.hit(p, el) };
  }

  /** 그 점에서 실제로 손가락이 닿는 것 */
  private hit(p: Point, el: HTMLElement): Element {
    const c = this.client(p);
    const top = document.elementFromPoint(c.x, c.y);
    if (!top || !this.root.contains(top)) return el; // 폰이 화면 밖에 있으면 그 부품에 바로
    if (process.env.NODE_ENV !== "production" && !el.contains(top) && !top.contains(el)) console.warn("[demo] 가려짐", el, top);
    return top;
  }

  private client(p: Point): Point {
    const o = this.root.getBoundingClientRect();
    return { x: o.left + p.x * this.k, y: o.top + p.y * this.k };
  }

  /* ── 손가락 ── */

  private put(i: number, p: Point) {
    if (!i) this.at = p;
    this.dots[i].style.translate = `${p.x}px ${p.y}px`;
  }

  private async glide(to: Point) {
    this.dots[0].style.opacity = "1";
    const from = this.at;
    const far = Math.hypot(to.x - from.x, to.y - from.y);
    if (far > 3) await this.tween(Math.min(620, 260 + far), (t) => this.put(0, { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t }));
  }

  private send(type: string, target: Element, p: Point, i = 0) {
    const c = this.client(p);
    const down = type === "pointerdown" || type === "pointermove";
    target.dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        composed: true,
        pointerId: ID + i,
        pointerType: "mouse",
        isPrimary: i === 0,
        button: type === "pointermove" ? -1 : 0,
        buttons: down ? 1 : 0,
        clientX: c.x,
        clientY: c.y,
        detail: type === "click" ? 1 : 0,
        view: window,
      }),
    );
  }

  private press(target: Element, p: Point, i = 0) {
    this.dots[i].style.scale = "0.85";
    this.dots[i].style.background = "rgba(49,130,246,.75)";
    this.pressed.set(i, { target, p });
    this.send("pointerdown", target, p, i);
  }

  private move(p: Point, i = 0) {
    this.put(i, p);
    const s = this.pressed.get(i);
    if (!s) return;
    s.p = p;
    this.send("pointermove", s.target, p, i);
  }

  private lift(i = 0, type = "pointerup") {
    const s = this.pressed.get(i);
    this.dots[i].style.scale = "1.15";
    this.dots[i].style.background = "rgba(49,130,246,.38)";
    if (!s) return;
    this.pressed.delete(i);
    this.send(type, s.target, s.p, i);
  }

  /* ── 대본에서 쓰는 손짓 ── */

  wait(ms: number) {
    return new Promise<void>((ok, no) => {
      if (this.signal.aborted) return no(new Stopped());
      const off = () => {
        clearTimeout(id);
        no(new Stopped());
      };
      const id = setTimeout(() => {
        this.signal.removeEventListener("abort", off);
        ok();
      }, ms);
      this.signal.addEventListener("abort", off, { once: true });
    });
  }

  private tween(ms: number, f: (t: number) => void) {
    return new Promise<void>((ok, no) => {
      const t0 = performance.now();
      const step = () => {
        if (this.signal.aborted) return no(new Stopped());
        const t = Math.min(1, (performance.now() - t0) / ms);
        f(ease(t));
        if (t < 1) requestAnimationFrame(step);
        else ok();
      };
      requestAnimationFrame(step);
    });
  }

  /** 누르기 */
  async tap(sel: string, at: [number, number] = [0.5, 0.5], after = 650) {
    const a = await this.aim(sel, ...at);
    await this.wait(120);
    this.press(a.target, a);
    await this.wait(110);
    this.lift();
    this.send("click", a.target, a);
    await this.wait(after);
  }

  /** 빠르게 두 번 누르기 */
  async double(sel: string, at: [number, number] = [0.5, 0.5], after = 1000) {
    const a = await this.aim(sel, ...at);
    for (let i = 0; i < 2; i++) {
      this.press(a.target, a);
      await this.wait(60);
      this.lift();
      this.send("click", a.target, a);
      await this.wait(70);
    }
    this.send("dblclick", a.target, a);
    await this.wait(after);
  }

  /** 꾹 누르고 있기 */
  async hold(sel: string, ms = 1100, at: [number, number] = [0.5, 0.5], after = 700) {
    const a = await this.aim(sel, ...at);
    this.press(a.target, a);
    await this.wait(ms);
    this.lift();
    await this.wait(after);
  }

  /** 끌기. dx·dy 는 폰 화면 크기 기준 */
  async drag(sel: string, dx: number, dy: number, { hold = 90, ms = 650, rest = 140, at = [0.5, 0.5] }: DragOpt = {}, after = 700) {
    const a = await this.aim(sel, ...at);
    this.press(a.target, a);
    await this.wait(hold);
    await this.tween(ms, (t) => this.move({ x: a.x + dx * t, y: a.y + dy * t }));
    if (rest) await this.wait(rest);
    this.lift();
    await this.wait(after);
  }

  /** 누른 채 길 따라 움직이기. 점은 그 부품 안의 비율(0~1) */
  async trace(sel: string, points: [number, number][], ms = 1400, after = 700) {
    const a = await this.aim(sel, ...points[0]);
    const b = this.box(a.el);
    const at = (p: [number, number]) => ({ x: b.x + b.w * p[0], y: b.y + b.h * p[1] });
    this.press(a.target, a);
    await this.wait(90);
    for (let i = 1; i < points.length; i++) {
      const [f, t] = [at(points[i - 1]), at(points[i])];
      const t0 = performance.now();
      const each = ms / (points.length - 1);
      for (let q = 0; q < 1; ) {
        await this.frame();
        q = Math.min(1, (performance.now() - t0) / each);
        this.move({ x: f.x + (t.x - f.x) * q, y: f.y + (t.y - f.y) * q });
      }
    }
    await this.wait(120);
    this.lift();
    await this.wait(after);
  }

  private frame() {
    return new Promise<void>((ok, no) => requestAnimationFrame(() => (this.signal.aborted ? no(new Stopped()) : ok())));
  }

  /** 두 손가락으로 벌리거나(ratio > 1) 오므리기. ratio 1 이면 두 손가락으로 톡 */
  async pinch(sel: string, ratio = 2.2, after = 900) {
    const a = await this.aim(sel);
    const b = this.box(a.el);
    const far = Math.min(b.w, b.h, 260) * 0.42;
    const from = ratio > 1 ? far / ratio : far;
    const at = (r: number, s: 1 | -1) => ({ x: a.x + s * r * 0.8, y: a.y - s * r * 0.6 });
    this.dots[1].style.opacity = "1";
    this.put(0, at(from, -1));
    this.put(1, at(from, 1));
    await this.wait(260);
    this.press(a.target, at(from, -1), 0);
    this.press(a.target, at(from, 1), 1);
    await this.wait(90);
    if (ratio !== 1) {
      await this.tween(750, (t) => {
        const r = from + (from * ratio - from) * t;
        this.move(at(r, -1), 0);
        this.move(at(r, 1), 1);
      });
      await this.wait(120);
    }
    this.lift(0);
    this.lift(1);
    this.dots[1].style.opacity = "0";
    await this.wait(after);
  }

  /** 손가락으로 화면을 밀어 올려 dy 만큼 내려 보기(음수면 다시 위로) */
  async scroll(sel: string, dy: number, ms = 1100, after = 500) {
    let p: HTMLElement | null = await this.need(sel);
    const can = (e: HTMLElement) => /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 1;
    const inside = p.querySelectorAll<HTMLElement>("*");
    const start = p;
    while (p && p !== this.root && !can(p)) p = p.parentElement;
    if (!p || p === this.root) p = [...inside].find(can) ?? null;
    if (!p) throw new Missing(`${sel} (내릴 수 있는 곳)`);
    const b = this.box(start === p ? p : p);
    const y0 = b.y + b.h * (dy > 0 ? 0.72 : 0.3);
    await this.glide({ x: b.x + b.w * 0.6, y: y0 });
    this.dots[0].style.scale = "0.85";
    const from = p.scrollTop;
    const box = p;
    const snap = box.style.scrollSnapType;
    box.style.scrollSnapType = "none";
    await this.tween(ms, (t) => {
      box.scrollTop = from + dy * t;
      this.put(0, { x: b.x + b.w * 0.6, y: y0 - Math.max(-b.h * 0.42, Math.min(b.h * 0.42, dy)) * t });
    });
    box.style.scrollSnapType = snap;
    this.dots[0].style.scale = "1.15";
    await this.wait(after);
  }

  /** 글자 치기 */
  async type(sel: string, text: string, after = 500) {
    const a = await this.aim(sel);
    const el = a.el as HTMLInputElement;
    const set = Object.getOwnPropertyDescriptor(el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype, "value")!.set!;
    for (let i = 1; i <= text.length; i++) {
      set.call(el, text.slice(0, i));
      el.dispatchEvent(new Event("input", { bubbles: true }));
      await this.wait(70);
    }
    await this.wait(after);
  }

  /** 손대지 않아도 움직이는 곳을 테두리로 짚어 준다 */
  async show(sel: string, ms = 2200) {
    const el = await this.need(sel);
    await this.reveal(el);
    this.dots[0].style.opacity = "0";
    this.ring.style.opacity = "1";
    const t0 = performance.now();
    while (performance.now() - t0 < ms) {
      await this.frame();
      const b = this.box(el);
      Object.assign(this.ring.style, { translate: `${b.x - 4}px ${b.y - 4}px`, width: `${b.w + 8}px`, height: `${b.h + 8}px` });
    }
    this.ring.style.opacity = "0";
    await this.wait(200);
  }

  end() {
    for (const i of [...this.pressed.keys()]) this.lift(i, "pointercancel");
    const gone = [...this.dots, this.ring];
    gone.forEach((d) => (d.style.opacity = "0"));
    setTimeout(() => gone.forEach((d) => d.remove()), 250);
  }
}

/** 시연을 돌린다. 사람이 폰을 만지면 바로 비켜 준다. */
export async function playDemo(root: HTMLElement, demo: Demo, stop: AbortSignal): Promise<DemoEnd> {
  const own = new AbortController();
  const quit = () => own.abort();
  const touched = (e: Event) => e.isTrusted && quit();
  if (stop.aborted) return "stopped";
  stop.addEventListener("abort", quit, { once: true });
  root.addEventListener("pointerdown", touched, true);
  root.addEventListener("wheel", touched, { capture: true, passive: true });
  const restore = allowDemoPointers();
  const d = new Driver(root, own.signal);
  try {
    await d.wait(500);
    await demo(d);
    await d.wait(600);
    return "done";
  } catch (e) {
    if (e instanceof Stopped) return "stopped";
    if (e instanceof Missing) {
      console.warn("[demo] 못 찾음:", e.message);
      return "missing";
    }
    throw e;
  } finally {
    d.end();
    restore();
    stop.removeEventListener("abort", quit);
    root.removeEventListener("pointerdown", touched, true);
    root.removeEventListener("wheel", touched, true);
  }
}
