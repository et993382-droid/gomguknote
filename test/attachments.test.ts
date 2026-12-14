import test from "node:test";
import assert from "node:assert/strict";
import { setup } from "./helpers";

const base = { title: "프로젝트", summary: "설명", stage: "design" as const };

test("첨부: 파일은 key, 링크는 URL만 저장한다", async () => {
  const { db } = setup();
  const project = await db.projects.create(base);

  const file = await db.attachments.create(project.id, {
    name: "보고서.pdf",
    type: "file",
    filePath: "uploads/abc/보고서.pdf",
    fileSize: 1234,
    // 파일 타입에는 링크가 저장되지 않는다
    externalUrl: "https://example.com",
  });
  assert.equal(file.filePath, "uploads/abc/보고서.pdf");
  assert.equal(file.externalUrl, null);
  assert.equal(file.fileSize, 1234);
  assert.equal(file.deletedAt, null);

  const link = await db.attachments.create(project.id, {
    name: "참고 링크",
    type: "link",
    externalUrl: "https://example.com/doc",
    filePath: "uploads/무시.pdf",
  });
  assert.equal(link.externalUrl, "https://example.com/doc");
  assert.equal(link.filePath, null);
});

test("첨부 목록은 만든 순서(createdAt asc)로 나온다", async () => {
  const { db, clock } = setup();
  const project = await db.projects.create(base);
  const first = await db.attachments.create(project.id, { name: "1", type: "link", externalUrl: "https://a.test" });
  clock.advance(1000);
  const second = await db.attachments.create(project.id, { name: "2", type: "link", externalUrl: "https://b.test" });

  const list = await db.attachments.list(project.id);
  assert.deepEqual(list.map((a) => a.id), [first.id, second.id]);
});

test("소프트 삭제된 첨부는 공개 목록에서 빠지고 완전 삭제용 목록에는 남는다", async () => {
  const { db, clock } = setup();
  const project = await db.projects.create(base);
  const att = await db.attachments.create(project.id, {
    name: "지울 파일",
    type: "file",
    filePath: "uploads/x/y.pdf",
  });

  const deleted = await db.attachments.softDelete(project.id, att.id);
  assert.equal(deleted?.deletedAt, clock.now().toISOString());

  assert.deepEqual(await db.attachments.list(project.id), []);
  const all = await db.attachments.list(project.id, { includeDeleted: true });
  assert.deepEqual(all.map((a) => a.id), [att.id]);
});

test("다른 프로젝트의 첨부는 조회·삭제되지 않는다", async () => {
  const { db } = setup();
  const a = await db.projects.create(base);
  const b = await db.projects.create(base);
  const att = await db.attachments.create(a.id, { name: "A", type: "link", externalUrl: "https://a.test" });

  assert.equal(await db.attachments.get(b.id, att.id), null);
  assert.equal(await db.attachments.softDelete(b.id, att.id), null);
  assert.ok(await db.attachments.get(a.id, att.id));
});
