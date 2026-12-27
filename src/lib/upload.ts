// 업로드 정책 — 크기 제한 + 확장자/MIME 허용 목록.
// 서버(api/upload)와 클라이언트(업로드 위젯)가 같은 기준을 쓰도록 한 곳에 모아 둔다.
// 서버 전용 import가 없으므로 클라이언트 컴포넌트에서도 안전하다.

// Lambda 요청 한도(6MB)에는 base64 로 약 1.33배 커진 본문이 들어가므로 4MB 를 넘기지 않는다
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // 4MB
export const MAX_UPLOAD_LABEL = "4MB";

// 확장자 → 허용 MIME 후보 (브라우저가 주는 Content-Type이 이 중 하나여야 함)
const MIME_BY_EXT: Record<string, string[]> = {
  pdf: ["application/pdf"],
  png: ["image/png"],
  jpg: ["image/jpeg"],
  jpeg: ["image/jpeg"],
  webp: ["image/webp"],
  gif: ["image/gif"],
  txt: ["text/plain"],
  md: ["text/markdown", "text/plain"],
  csv: ["text/csv", "text/plain", "application/vnd.ms-excel"],
  pptx: [
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ],
  docx: [
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ],
  xlsx: ["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"],
  hwp: ["application/x-hwp", "application/haansofthwp", "application/octet-stream"],
  hwpx: ["application/hwp+zip", "application/zip", "application/octet-stream"],
  zip: ["application/zip", "application/x-zip-compressed"],
};

export const ALLOWED_EXTENSIONS = Object.keys(MIME_BY_EXT);

// <input type="file" accept="...">
export const ACCEPT_ATTR = ALLOWED_EXTENSIONS.map((ext) => `.${ext}`).join(",");

export function extensionOf(name: string): string {
  const match = /\.([a-z0-9]+)$/i.exec(name.trim());
  return match ? match[1]!.toLowerCase() : "";
}

export type UploadCheck =
  | { ok: true; extension: string }
  | { ok: false; status: number; error: string };

// name/size는 업로드된 파일 메타데이터, mime은 브라우저가 선언한 Content-Type
export function checkUpload(
  name: string,
  mime: string | null | undefined,
  size: number,
): UploadCheck {
  const extension = extensionOf(name);

  if (!extension || !(extension in MIME_BY_EXT)) {
    return {
      ok: false,
      status: 415,
      error: `허용되지 않는 파일 형식입니다. (${ALLOWED_EXTENSIONS.join(", ")})`,
    };
  }

  if (!Number.isFinite(size) || size <= 0) {
    return { ok: false, status: 400, error: "빈 파일은 업로드할 수 없습니다." };
  }

  if (size > MAX_UPLOAD_BYTES) {
    return {
      ok: false,
      status: 413,
      error: `파일이 너무 큽니다. 최대 ${MAX_UPLOAD_LABEL}까지 올릴 수 있습니다.`,
    };
  }

  // 브라우저가 형식을 못 알아내면 application/octet-stream으로 보낸다 — 이건 허용
  const declared = (mime ?? "").toLowerCase().trim();
  const allowedMimes = MIME_BY_EXT[extension]!;
  if (
    declared &&
    declared !== "application/octet-stream" &&
    !allowedMimes.includes(declared)
  ) {
    return {
      ok: false,
      status: 415,
      error: "파일 내용과 확장자가 맞지 않습니다.",
    };
  }

  return { ok: true, extension };
}
