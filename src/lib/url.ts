// 외부 URL 가드 — http/https 스킴만 허용한다.
// javascript:, data:, vbscript: 같은 스킴이 <a href>에 그대로 들어가면 XSS가 되므로
// 입력 검증(서버)과 렌더링(클라이언트) 양쪽에서 이 함수를 통과시킨다.
// 서버 전용 import가 없으므로 클라이언트 컴포넌트에서도 안전하게 쓸 수 있다.

export function isHttpUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  try {
    const url = new URL(trimmed);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

// 여러 후보 중 처음으로 유효한 http(s) URL을 돌려주고, 없으면 null
export function safeHttpUrl(
  ...values: (string | null | undefined)[]
): string | null {
  for (const value of values) {
    if (isHttpUrl(value)) return value.trim();
  }
  return null;
}
