/** 메인에서 적은 아이디어를 AI 디렉터로 넘기는 sessionStorage 자리. URL 에 싣지 않아 서버 로그에 남지 않는다. */
export const IDEA_HANDOFF_KEY = "tactile-idea-handoff";
/** 예시 보기에서 고른 움직임 하나를 내 앱에 넣은 채로 시작하게 하는 자리 */
export const MOTION_HANDOFF_KEY = "tactile-motion-handoff";
/** 분야별 예시에서 [내 앱 만들기]로 들고 온 앱(글 + 설계도). 만들던 앱보다 먼저다. */
export const SPEC_HANDOFF_KEY = "tactile-spec-handoff";
/** 만들던 앱(글 + 설계도). 다른 화면을 구경하고 돌아와도 이어지게 이 탭에만 둔다. */
export const DRAFT_KEY = "tactile-draft";

const HANDOFFS = [IDEA_HANDOFF_KEY, MOTION_HANDOFF_KEY, SPEC_HANDOFF_KEY];
export type Handoff = { idea: string | null; motion: string | null; spec: string | null };
/** 들고 온 것. 화면을 그리는 도중에 불릴 수 있어(그리다 버려질 수도 있다) 비우지는 않는다 */
export function peekHandoff(): Handoff | null {
  const [idea, motion, spec] = HANDOFFS.map((k) => sessionStorage.getItem(k));
  return idea || motion || spec ? { idea, motion, spec } : null;
}
export const clearHandoff = () => HANDOFFS.forEach((k) => sessionStorage.removeItem(k));
/** 들고 갈 것을 놓는다. 전에 들고 가다 만 것은 치운다 */
export function handOff(items: Partial<Record<"idea" | "motion" | "spec", string>>) {
  clearHandoff();
  if (items.idea) sessionStorage.setItem(IDEA_HANDOFF_KEY, items.idea);
  if (items.motion) sessionStorage.setItem(MOTION_HANDOFF_KEY, items.motion);
  if (items.spec) sessionStorage.setItem(SPEC_HANDOFF_KEY, items.spec);
}
