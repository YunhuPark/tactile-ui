export const TEXT_ACCEPT = ".md,.markdown,.txt,.html,.htm";
const MAX_BYTES = 1024 * 1024;

/** UTF-8 이 아니면 예전 한글 윈도 형식(CP949)으로 읽는다. 메모장에서 ANSI 로 저장한 파일이 깨지지 않게. */
export function decodeText(buf: ArrayBuffer): string {
  const b = new Uint8Array(buf);
  if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder("utf-16le").decode(buf);
  if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder("utf-16be").decode(buf);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(buf);
  } catch {
    return new TextDecoder("euc-kr").decode(buf);
  }
}

/** 기획서 파일을 글로 읽는다. 못 읽는 파일이면 다음에 뭘 하면 되는지까지 알려 주는 오류를 던진다. */
export async function readTextFile(file: File): Promise<string> {
  if (!/\.(md|markdown|txt|html?)$/i.test(file.name)) {
    throw new Error(
      /\.(pdf|docx?|hwpx?|pptx?)$/i.test(file.name)
        ? "PDF·워드·한글 파일은 아직 못 읽어요. 파일을 열어 글을 복사한 뒤 위 칸에 붙여 넣어 주세요."
        : "이 파일은 읽을 수 없어요. 글 파일(txt, md, html)이나 이미지(png, jpg)를 넣어 주세요.",
    );
  }
  if (file.size > MAX_BYTES) throw new Error("파일이 너무 커요(1MB 이하). 앱 설명이 있는 부분만 붙여 넣어 주세요.");
  const text = decodeText(await file.arrayBuffer());
  if (!text.trim()) throw new Error("파일이 비어 있어요. 내용이 있는 파일을 넣어 주세요.");
  return text;
}
