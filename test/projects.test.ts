import test from "node:test";
import assert from "node:assert/strict";
import { setup } from "./helpers";
import { projectListSortKey, trashSortKey, isValidId } from "../src/lib/db/keys";

const base = {
  title: "제목",
  summary: "한 줄 설명",
  stage: "imagination" as const,
};

test("프로젝트 생성 → 조회 왕복", async () => {
  const { db, clock } = setup();
  const created = await db.projects.create({ ...base, content: "본문", sortOrder: 3 });

  assert.match(created.id, /^[0-9a-f-]{36}$/);
  assert.equal(created.createdAt, clock.now().toISOString());
  assert.equal(created.deletedAt, null);
  assert.equal(created.thumbnailKey, null);

  const found = await db.projects.get(created.id);
  assert.ok(found);
  assert.deepEqual(found, created);
});

test("값이 없는 id·경로 조작 문자열은 조회하지 않는다", async () => {
  const { db, fake } = setup();
  assert.equal(await db.projects.get("no-such-id"), null);
  assert.equal(fake.calls.length, 1, "모양이 맞는 id는 조회는 한다(결과 없음)");

  // 키·구분자를 건드릴 수 있는 문자열은 DynamoDB까지 가지 않는다
  assert.equal(await db.projects.get("../../etc/passwd"), null);
  assert.equal(await db.projects.get("a#b"), null);
  assert.equal(await db.projects.get("a".repeat(65)), null);
  assert.equal(fake.calls.length, 1, "잘못된 id는 DynamoDB까지 가지 않는다");

  assert.equal(isValidId("123e4567-e89b-12d3-a456-426614174000"), true);
  assert.equal(isValidId(""), false);
  assert.equal(isValidId("x".repeat(65)), false);
});

test("목록 정렬: sortOrder 오름차순 → createdAt 내림차순", async () => {
  const { db, clock } = setup();
  const first = await db.projects.create({ ...base, title: "A", sortOrder: 2 });
  clock.advance(1000);
  const second = await db.projects.create({ ...base, title: "B", sortOrder: 1 });
  clock.advance(1000);
  const third = await db.projects.create({ ...base, title: "C", sortOrder: 2 });

  const { items, total } = await db.projects.list();
  assert.equal(total, 3);
  // sortOrder 1이 먼저, 같은 sortOrder 2 안에서는 나중에 만든 C가 먼저
  assert.deepEqual(items.map((p) => p.title), ["B", "C", "A"]);
  assert.deepEqual(
    items.map((p) => p.id).sort(),
    [first.id, second.id, third.id].sort(),
  );
});

test("페이지네이션: 9개씩, 마지막 페이지와 빈 페이지", async () => {
  const { db, clock, fake } = setup();
  for (let i = 1; i <= 10; i += 1) {
    clock.advance(1000);
    await db.projects.create({ ...base, title: `P${i}`, sortOrder: i });
  }

  const page1 = await db.projects.list({ page: 1, pageSize: 9 });
  const page2 = await db.projects.list({ page: 2, pageSize: 9 });
  const page3 = await db.projects.list({ page: 3, pageSize: 9 });

  assert.equal(page1.total, 10);
  assert.equal(page1.items.length, 9);
  assert.equal(page2.items.length, 1);
  assert.equal(page3.items.length, 0);
  assert.equal(page1.items[0]!.title, "P1");
  assert.equal(page2.items[0]!.title, "P10");
  // 페이지 사이에 겹치는 항목이 없다
  const ids = new Set([...page1.items, ...page2.items].map((p) => p.id));
  assert.equal(ids.size, 10);

  // 범위를 한참 벗어난 페이지는 목록을 읽지 않고 바로 빈 결과 (COUNT 조회 1번)
  fake.calls.length = 0;
  const far = await db.projects.list({ page: 500, pageSize: 9 });
  assert.deepEqual(far.items, []);
  assert.equal(far.total, 10);
  assert.deepEqual(fake.calls, ["QueryCommand"]);
});

test("소프트 삭제 → 휴지통 → 복원", async () => {
  const { db, clock } = setup();
  const project = await db.projects.create({ ...base, title: "삭제될 것" });

  assert.equal(await db.projects.softDelete(project.id), true);
  const deleted = await db.projects.get(project.id);
  assert.ok(deleted);
  assert.equal(deleted.deletedAt, clock.now().toISOString());

  assert.deepEqual((await db.projects.list()).items, []);
  assert.equal((await db.projects.list()).total, 0);
  const trash = await db.projects.listTrash();
  assert.deepEqual(trash.map((p) => p.id), [project.id]);

  assert.equal(await db.projects.restore(project.id), true);
  assert.deepEqual((await db.projects.list()).items.map((p) => p.id), [project.id]);
  assert.deepEqual(await db.projects.listTrash(), []);
});

test("휴지통은 최근 삭제 순으로 정렬된다", async () => {
  const { db, clock } = setup();
  const a = await db.projects.create({ ...base, title: "A" });
  const b = await db.projects.create({ ...base, title: "B" });

  await db.projects.softDelete(a.id);
  clock.advance(5000);
  await db.projects.softDelete(b.id);

  assert.deepEqual((await db.projects.listTrash()).map((p) => p.id), [b.id, a.id]);
});

test("수정: 바뀐 값만 반영하고 정렬 키도 따라 움직인다", async () => {
  const { db, clock } = setup();
  const a = await db.projects.create({ ...base, title: "A", sortOrder: 1 });
  const b = await db.projects.create({ ...base, title: "B", sortOrder: 2 });

  clock.advance(1000);
  const updated = await db.projects.update(a.id, { sortOrder: 5, stage: "design" });
  assert.ok(updated);
  assert.equal(updated.sortOrder, 5);
  assert.equal(updated.stage, "design");
  assert.equal(updated.title, "A", "보내지 않은 값은 그대로");
  assert.notEqual(updated.updatedAt, a.updatedAt);

  assert.deepEqual((await db.projects.list()).items.map((p) => p.id), [b.id, a.id]);
  assert.equal(await db.projects.update("no-such-id", { title: "x" }), null);
});

test("완전 삭제: 요구사항·첨부까지 함께 지운다", async () => {
  const { db, fake } = setup();
  const project = await db.projects.create({ ...base, title: "지울 것" });
  const other = await db.projects.create({ ...base, title: "남을 것" });
  await db.requirements.create(project.id, { content: "요구사항", sortOrder: 1 });
  await db.attachments.create(project.id, {
    name: "링크",
    type: "link",
    externalUrl: "https://example.com",
  });

  assert.equal(await db.projects.purge(project.id), true);
  assert.equal(await db.projects.get(project.id), null);
  assert.deepEqual(await db.requirements.list(project.id), []);
  assert.deepEqual(await db.attachments.list(project.id), []);

  // 다른 프로젝트는 그대로
  assert.ok(await db.projects.get(other.id));
  // 프로젝트 파티션에 남은 항목이 없다
  const left = fake.all().filter((item) => String(item.pk).includes(project.id));
  assert.deepEqual(left, []);
});

test("없는 프로젝트의 완전 삭제·복원은 false", async () => {
  const { db } = setup();
  assert.equal(await db.projects.purge("no-such-id"), false);
  assert.equal(await db.projects.restore("no-such-id"), false);
  assert.equal(await db.projects.softDelete("no-such-id"), false);
});

test("정렬 키: sortOrder·시각이 같아도 id로 순서가 고정된다", () => {
  const t = "2026-12-15T00:00:00.000Z";
  const a = projectListSortKey(0, t, "aaa");
  const b = projectListSortKey(0, t, "bbb");
  assert.ok(a < b);
  // sortOrder가 작으면 먼저
  assert.ok(projectListSortKey(-1, t, "zzz") < projectListSortKey(0, t, "aaa"));
  // 같은 sortOrder면 최신이 먼저 (역시간)
  assert.ok(projectListSortKey(0, "2026-12-16T00:00:00.000Z", "z") < projectListSortKey(0, t, "a"));
  // 휴지통도 최신이 먼저
  assert.ok(trashSortKey("2026-12-16T00:00:00.000Z", "z") < trashSortKey(t, "a"));
});
