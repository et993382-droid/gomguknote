import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { getAdminSession } from "@/lib/auth";
import {
  isS3Configured,
  putObject,
  buildObjectKey,
  getSignedDownloadUrl,
} from "@/lib/s3";
import { MAX_UPLOAD_BYTES, MAX_UPLOAD_LABEL, checkUpload } from "@/lib/upload";

export const runtime = "nodejs";

// 파일명에서 안전한 문자만 남김
function sanitize(name: string): string {
  const base = name.replace(/[^a-zA-Z0-9._-]+/g, "_");
  return base.slice(-80) || "file";
}

// 파일 업로드 (관리자만) — S3에 저장 후 key와 즉시 사용 가능한 presigned url 반환
export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "권한 없음" }, { status: 401 });

  if (!isS3Configured()) {
    return NextResponse.json({ error: "S3 미설정 (.env 확인)" }, { status: 503 });
  }

  // 본문을 메모리에 올리기 전에 크기부터 확인 (multipart 오버헤드 감안해 64KB 여유)
  const declaredLength = Number(req.headers.get("content-length") ?? "0");
  if (
    Number.isFinite(declaredLength) &&
    declaredLength > MAX_UPLOAD_BYTES + 64 * 1024
  ) {
    return NextResponse.json(
      { error: `파일이 너무 큽니다. 최대 ${MAX_UPLOAD_LABEL}까지 올릴 수 있습니다.` },
      { status: 413 },
    );
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "업로드 요청을 읽지 못했습니다." }, { status: 400 });
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "파일 없음" }, { status: 400 });
  }

  // 크기·확장자·MIME 검증
  const check = checkUpload(file.name, file.type, file.size);
  if (!check.ok) {
    return NextResponse.json({ error: check.error }, { status: check.status });
  }

  const buf = Buffer.from(await file.arrayBuffer());
  const id = randomUUID();
  const key = buildObjectKey(["uploads", id, sanitize(file.name)]);

  await putObject(key, buf, file.type || "application/octet-stream");

  // 즉시 미리보기/표시 가능한 presigned URL (1시간)
  let url: string | null = null;
  try {
    url = await getSignedDownloadUrl(key, 3600);
  } catch {
    url = null;
  }

  return NextResponse.json({
    key,
    name: file.name,
    size: file.size,
    contentType: file.type || "application/octet-stream",
    url,
  });
}
