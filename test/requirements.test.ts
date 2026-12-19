import test from "node:test";
import assert from "node:assert/strict";
import { setup } from "./helpers";

const base = { title: "프로젝트", summary: "설명", stage: "requirements" as const };

test("요구사항 생성 → 정렬 (sortOrder asc → createdAt asc)", async () => {
  const { db, clock } = setup();
  const project = await db.projects.create(base);

  const b = await db.requirements.create(project.id, { content: "B", sortOrder: 2 });
  clock.advance(1000);
  const a = await db.requirements.create(project.id, { content: "A", sortOrder: 1 });
  clock.advance(1000);
  const c = await db.requirements.create(project.id, { content: "C", sortOrder: 2 });

  const list = await db.requirements.list(project.id);
  assert.deepEqual(list.map((r) => r.content), ["A", "B", "C"]);
  assert.deepEqual(list.map((r) => r.id), [a.id, b.id, c.id]);
  assert.equal(list[0]!.status, "draft", "기본 상태는 초안");
});

test("공개 화면용 필터: 확정(confirmed)만 보인다", async () => {
  const { db } = setup();
  const project = await db.projects.create(base);
  await db.requirements.create(project.id, { content: "초안", status: "draft", sortOrder: 1 });
  const confirmed = await db.requirements.create(project.id, {
    content: "확정",
    status: "confirmed",
    sortOrder: 2,
  });

  const publicList = await db.requirements.list(project.id, { status: "confirmed" });
  assert.deepEqual(publicList.map((r) => r.id), [confirmed.id]);

  const adminList = await db.requirements.list(project.id);
  assert.equal(adminList.length, 2);
});

test("요구사항 수정: 내용·상태·순서", async () => {
  const { db, clock } = setup();
  const project = await db.projects.create(base);
  const req = await db.requirements.create(project.id, { content: "처음", sortOrder: 1 });

  clock.advance(2000);
  const updated = await db.requirements.update(project.id, req.id, {
    content: "고침",
    status: "confirmed",
  });
  assert.ok(updated);
  assert.equal(updated.content, "고침");
  assert.equal(updated.status, "confirmed");
  assert.equal(updated.sortOrder, 1);
  assert.notEqual(updated.updatedAt, req.updatedAt);
});

test("다른 프로젝트의 요구사항은 조회·수정·삭제되지 않는다", async () => {
  const { db } = setup();
  const a = await db.projects.create(base);
  const b = await db.projects.create(base);
  const req = await db.requirements.create(a.id, { content: "A의 것" });

  assert.equal(await db.requirements.get(b.id, req.id), null);
  assert.equal(await db.requirements.update(b.id, req.id, { content: "해킹" }), null);
  assert.equal(await db.requirements.remove(b.id, req.id), false);

  const still = await db.requirements.get(a.id, req.id);
  assert.equal(still?.content, "A의 것");
  assert.deepEqual(await db.requirements.list(b.id), []);
});

test("요구사항 삭제", async () => {
  const { db } = setup();
  const project = await db.projects.create(base);
  const req = await db.requirements.create(project.id, { content: "지울 것" });

  assert.equal(await db.requirements.remove(project.id, req.id), true);
  assert.deepEqual(await db.requirements.list(project.id), []);
  assert.equal(await db.requirements.remove(project.id, req.id), false);
});

test("없는 프로젝트의 요구사항 목록은 빈 배열", async () => {
  const { db } = setup();
  assert.deepEqual(await db.requirements.list("no-such-id"), []);
});
