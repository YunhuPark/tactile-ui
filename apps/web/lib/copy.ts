/**
 * 클립보드에 쓴다. 브라우저가 Clipboard API 를 막으면(권한·iframe·http) 예전 방식으로 한 번 더 시도하고,
 * 그래도 안 되면 false 를 돌려 화면에서 실패를 알리게 한다.
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

export const COPY_FAILED = "브라우저가 복사를 막았어요. 주소창 옆에서 클립보드 권한을 허용한 뒤 다시 눌러 주세요.";
