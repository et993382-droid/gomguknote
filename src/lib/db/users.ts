import { GetCommand, PutCommand } from "@aws-sdk/lib-dynamodb";
import { randomUUID } from "crypto";
import type { UserRecord, UserRole } from "../models";
import type { DbContext } from "./context";
import { USER_META_SK, userPk } from "./keys";
import type { Item } from "./query";

function toRecord(item: Item): UserRecord {
  return {
    id: String(item.id),
    email: String(item.email ?? ""),
    passwordHash: String(item.passwordHash ?? ""),
    name: (item.name as string | null | undefined) ?? null,
    role: (item.role as UserRole | undefined) ?? "admin",
    createdAt: String(item.createdAt ?? ""),
  };
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

// 관리자 로그인: 이메일이 파티션 키라 조회 한 번이면 끝난다
export async function getUserByEmail(
  ctx: DbContext,
  email: string,
): Promise<UserRecord | null> {
  const normalized = normalizeEmail(email);
  if (!normalized) return null;
  const out = await ctx.client.send(
    new GetCommand({
      TableName: ctx.table,
      Key: { pk: userPk(normalized), sk: USER_META_SK },
    }),
  );
  const item = out.Item as Item | undefined;
  return item ? toRecord(item) : null;
}

// 관리자 계정 생성/갱신 (비밀번호 해시는 호출부가 만든다)
export async function upsertAdminUser(
  ctx: DbContext,
  input: { email: string; passwordHash: string; name?: string | null },
): Promise<UserRecord> {
  const email = normalizeEmail(input.email);
  const existing = await getUserByEmail(ctx, email);
  const record: UserRecord = {
    id: existing?.id ?? randomUUID(),
    email,
    passwordHash: input.passwordHash,
    name: input.name ?? existing?.name ?? "관리자",
    role: "admin",
    createdAt: existing?.createdAt ?? ctx.now().toISOString(),
  };
  await ctx.client.send(
    new PutCommand({
      TableName: ctx.table,
      Item: {
        pk: userPk(email),
        sk: USER_META_SK,
        ...record,
      },
    }),
  );
  return record;
}
