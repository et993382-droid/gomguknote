import test from "node:test";
import assert from "node:assert/strict";
import { isHttpUrl, safeHttpUrl } from "../src/lib/url";
import { checkUpload, MAX_UPLOAD_BYTES } from "../src/lib/upload";
import { projectCreateSchema, attachmentCreateSchema } from "../src/lib/validators";
import { checkRateLimit, recordFailure, resetRateLimit } from "../src/lib/rate-limit";

// ── 외부 URL 스킴 가드 ────────────────────────────────────────────
test("http/https만 URL로 인정한다", () => {
  assert.equal(isHttpUrl("https://example.com"), true);
  assert.equal(isHttpUrl("http://example.com/a?b=1"), true);
  assert.equal(isHttpUrl(" javascript:alert(1)"), false);
  assert.equal(isHttpUrl("JavaScript:alert(1)"), false);
  assert.equal(isHttpUrl("data:text/html;base64,PHNjcmlwdD4="), false);
  assert.equal(isHttpUrl("vbscript:msgbox(1)"), false);
  assert.equal(isHttpUrl("example.com"), false);
  assert.equal(isHttpUrl(""), false);
  assert.equal(isHttpUrl(null), false);
});

test("safeHttpUrl은 첫 번째 유효한 값만 돌려준다", () => {
  assert.equal(safeHttpUrl("javascript:x", "https://ok.test"), "https://ok.test");
  assert.equal(safeHttpUrl(null, undefined, ""), null);
});

// ── 업로드 가드 ──────────────────────────────────────────────────
test("업로드: 확장자·MIME·크기 검사", () => {
  assert.deepEqual(checkUpload("a.pdf", "application/pdf", 1000), {
    ok: true,
    extension: "pdf",
  });
  // 브라우저가 형식을 모를 때 오는 octet-stream은 허용
  assert.equal(checkUpload("a.hwp", "application/octet-stream", 10).ok, true);
  // 허용 목록에 없는 확장자
  const exe = checkUpload("a.exe", "application/octet-stream", 10);
  assert.equal(exe.ok, false);
  assert.equal(exe.ok === false && exe.status, 415);
  // 확장자와 MIME 불일치
  const mismatch = checkUpload("a.png", "text/html", 10);
  assert.equal(mismatch.ok, false);
  assert.equal(mismatch.ok === false && mismatch.status, 415);
  // 크기 초과
  const big = checkUpload("a.pdf", "application/pdf", MAX_UPLOAD_BYTES + 1);
  assert.equal(big.ok, false);
  assert.equal(big.ok === false && big.status, 413);
  // 빈 파일
  const empty = checkUpload("a.pdf", "application/pdf", 0);
  assert.equal(empty.ok, false);
  assert.equal(empty.ok === false && empty.status, 400);
});

// ── 입력 검증(zod) ───────────────────────────────────────────────
test("프로젝트 입력: javascript: 썸네일 URL은 거부", () => {
  const ok = projectCreateSchema.safeParse({
    title: "t",
    summary: "s",
    stage: "imagination",
    thumbnailUrl: "https://example.com/a.png",
  });
  assert.equal(ok.success, true);

  const bad = projectCreateSchema.safeParse({
    title: "t",
    summary: "s",
    stage: "imagination",
    thumbnailUrl: "javascript:alert(1)",
  });
  assert.equal(bad.success, false);

  const noStage = projectCreateSchema.safeParse({ title: "t", summary: "s", stage: "nope" });
  assert.equal(noStage.success, false);
});

test("첨부 입력: 링크 URL도 http/https만 통과", () => {
  assert.equal(
    attachmentCreateSchema.safeParse({
      name: "n",
      type: "link",
      externalUrl: "https://example.com",
    }).success,
    true,
  );
  assert.equal(
    attachmentCreateSchema.safeParse({
      name: "n",
      type: "link",
      externalUrl: "javascript:alert(1)",
    }).success,
    false,
  );
});

// ── 로그인 브루트포스 방어 ─────────────────────────────────────────
test("로그인 실패 5회 → 10분 차단, 성공 시 초기화", () => {
  const key = "login:1.2.3.4:test@example.com";
  const options = { limit: 5, windowMs: 60_000, blockMs: 60_000 };

  resetRateLimit(key);
  for (let i = 0; i < 4; i += 1) {
    assert.equal(checkRateLimit(key, options).allowed, true);
    recordFailure(key, options);
  }
  // 5번째 실패에서 차단 시작
  const fifth = recordFailure(key, options);
  assert.equal(fifth.allowed, false);
  const blocked = checkRateLimit(key, options);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterMs > 0);

  resetRateLimit(key);
  assert.equal(checkRateLimit(key, options).allowed, true);
});
