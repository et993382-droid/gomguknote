import test from "node:test";
import assert from "node:assert/strict";
import { hash, compare } from "bcryptjs";
import { setup } from "./helpers";

test("관리자 계정 생성 → 이메일로 조회 (대소문자 무시)", async () => {
  const { db } = setup();
  const passwordHash = await hash("password123", 10);
  const created = await db.users.upsertAdmin({
    email: "Admin@Example.com ",
    passwordHash,
  });

  assert.equal(created.email, "admin@example.com");
  assert.equal(created.role, "admin");

  const found = await db.users.getByEmail("ADMIN@example.COM");
  assert.ok(found);
  assert.equal(found.id, created.id);
  assert.equal(await compare("password123", found.passwordHash), true);
});

test("같은 이메일로 다시 만들면 id·createdAt은 유지하고 해시만 바꾼다", async () => {
  const { db, clock } = setup();
  const first = await db.users.upsertAdmin({
    email: "admin@example.com",
    passwordHash: await hash("oldpassword", 10),
  });

  clock.advance(60_000);
  const second = await db.users.upsertAdmin({
    email: "admin@example.com",
    passwordHash: await hash("newpassword", 10),
  });

  assert.equal(second.id, first.id);
  assert.equal(second.createdAt, first.createdAt);

  const found = await db.users.getByEmail("admin@example.com");
  assert.ok(found);
  assert.equal(await compare("newpassword", found.passwordHash), true);
  assert.equal(await compare("oldpassword", found.passwordHash), false);
});

test("없는 계정은 null", async () => {
  const { db } = setup();
  assert.equal(await db.users.getByEmail("nobody@example.com"), null);
  assert.equal(await db.users.getByEmail(""), null);
});
