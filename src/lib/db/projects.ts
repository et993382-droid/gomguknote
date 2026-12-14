import {
  BatchWriteCommand,
  DeleteCommand,
  GetCommand,
  PutCommand,
  QueryCommand,
} from "@aws-sdk/lib-dynamodb";
import { randomUUID } from "crypto";
import type { ProjectRecord } from "../models";
import type { StageKey } from "../stages";
import type { DbContext } from "./context";
import {
  GSI1_NAME,
  LIST_GSI1PK,
  PROJECT_META_SK,
  TRASH_GSI1PK,
  isValidId,
  projectListSortKey,
  projectPk,
  trashSortKey,
} from "./keys";

type Item = Record<string, unknown>;

export interface CreateProjectInput {
  title: string;
  summary: string;
  content?: string | null;
  stage: StageKey;
  thumbnailKey?: string | null;
  thumbnailUrl?: string | null;
  sortOrder?: number;
}

export interface UpdateProjectInput {
  title?: string;
  summary?: string;
  content?: string | null;
  stage?: StageKey;
  thumbnailKey?: string | null;
  thumbnailUrl?: string | null;
  sortOrder?: number;
}

export const PROJECT_PAGE_SIZE = 9;

function toRecord(item: Item): ProjectRecord {
  return {
    id: String(item.id),
    title: String(item.title ?? ""),
    summary: String(item.summary ?? ""),
    content: (item.content as string | null | undefined) ?? null,
    stage: (item.stage as StageKey | undefined) ?? "imagination",
    sortOrder: Number(item.sortOrder ?? 0),
    thumbnailKey: (item.thumbnailKey as string | null | undefined) ?? null,
    thumbnailUrl: (item.thumbnailUrl as string | null | undefined) ?? null,
    createdAt: String(item.createdAt ?? ""),
    updatedAt: String(item.updatedAt ?? ""),
    deletedAt: (item.deletedAt as string | null | undefined) ?? null,
  };
}

function toItem(record: ProjectRecord): Item {
  const item: Item = {
    pk: projectPk(record.id),
    sk: PROJECT_META_SK,
    ...record,
  };
  if (record.deletedAt) {
    item.gsi1pk = TRASH_GSI1PK;
    item.gsi1sk = trashSortKey(record.deletedAt, record.id);
  } else {
    item.gsi1pk = LIST_GSI1PK;
    item.gsi1sk = projectListSortKey(record.sortOrder, record.createdAt, record.id);
  }
  return item;
}

export async function createProject(
  ctx: DbContext,
  input: CreateProjectInput,
): Promise<ProjectRecord> {
  const now = ctx.now().toISOString();
  const record: ProjectRecord = {
    id: randomUUID(),
    title: input.title,
    summary: input.summary,
    content: input.content ?? null,
    stage: input.stage,
    sortOrder: Math.trunc(Number(input.sortOrder ?? 0)) || 0,
    thumbnailKey: input.thumbnailKey ?? null,
    thumbnailUrl: input.thumbnailUrl ?? null,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };

  await ctx.client.send(
    new PutCommand({
      TableName: ctx.table,
      Item: toItem(record),
      // 같은 id가 두 번 생기지 않도록 (UUID 충돌 방지)
      ConditionExpression: "attribute_not_exists(#pk)",
      ExpressionAttributeNames: { "#pk": "pk" },
    }),
  );

  return record;
}

// 휴지통 항목도 그대로 돌려준다. 노출 여부는 호출부가 deletedAt으로 판단한다.
export async function getProject(
  ctx: DbContext,
  id: string,
): Promise<ProjectRecord | null> {
  if (!isValidId(id)) return null;
  const out = await ctx.client.send(
    new GetCommand({
      TableName: ctx.table,
      Key: { pk: projectPk(id), sk: PROJECT_META_SK },
    }),
  );
  const item = out.Item as Item | undefined;
  return item ? toRecord(item) : null;
}

async function queryIndex(
  ctx: DbContext,
  gsi1pk: string,
  options: {
    limit?: number;
    exclusiveStartKey?: Record<string, unknown>;
    projection?: string;
  } = {},
): Promise<{ items: Item[]; lastEvaluatedKey?: Record<string, unknown> }> {
  const out = await ctx.client.send(
    new QueryCommand({
      TableName: ctx.table,
      IndexName: GSI1_NAME,
      KeyConditionExpression: "#g = :g",
      ExpressionAttributeNames: { "#g": "gsi1pk" },
      ExpressionAttributeValues: { ":g": gsi1pk },
      ScanIndexForward: true,
      ...(options.limit ? { Limit: options.limit } : {}),
      ...(options.exclusiveStartKey ? { ExclusiveStartKey: options.exclusiveStartKey } : {}),
      ...(options.projection ? { ProjectionExpression: options.projection } : {}),
    }),
  );
  return {
    items: (out.Items as Item[] | undefined) ?? [],
    lastEvaluatedKey: out.LastEvaluatedKey as Record<string, unknown> | undefined,
  };
}

async function countIndex(ctx: DbContext, gsi1pk: string): Promise<number> {
  let total = 0;
  let key: Record<string, unknown> | undefined;
  do {
    const out = await ctx.client.send(
      new QueryCommand({
        TableName: ctx.table,
        IndexName: GSI1_NAME,
        KeyConditionExpression: "#g = :g",
        ExpressionAttributeNames: { "#g": "gsi1pk" },
        ExpressionAttributeValues: { ":g": gsi1pk },
        Select: "COUNT",
        ...(key ? { ExclusiveStartKey: key } : {}),
      }),
    );
    total += Number(out.Count ?? 0);
    key = out.LastEvaluatedKey as Record<string, unknown> | undefined;
  } while (key);
  return total;
}

// 목록 페이지 (정렬: sortOrder asc → createdAt desc)
export async function listProjects(
  ctx: DbContext,
  options: { page?: number; pageSize?: number } = {},
): Promise<{ items: ProjectRecord[]; total: number }> {
  const pageSize = Math.max(1, options.pageSize ?? PROJECT_PAGE_SIZE);
  const page = Math.max(1, options.page ?? 1);
  const skip = (page - 1) * pageSize;

  const total = await countIndex(ctx, LIST_GSI1PK);

  // 범위를 벗어난 페이지는 빈 목록 (앞부분을 읽어 건너뛰는 비용도 들이지 않는다)
  if (skip >= total) return { items: [], total };

  // DynamoDB에는 OFFSET이 없어 페이지 앞부분을 키만 읽어 건너뛴다
  let key: Record<string, unknown> | undefined;
  let skipped = 0;
  while (skipped < skip) {
    const step = Math.min(pageSize, skip - skipped);
    const { items, lastEvaluatedKey } = await queryIndex(ctx, LIST_GSI1PK, {
      limit: step,
      exclusiveStartKey: key,
      projection: "pk",
    });
    skipped += items.length;
    key = lastEvaluatedKey;
    if (!key) return { items: [], total };
    if (items.length === 0) break;
  }

  const { items } = await queryIndex(ctx, LIST_GSI1PK, {
    limit: pageSize,
    exclusiveStartKey: key,
  });
  return { items: items.map(toRecord), total };
}

// 관리자 화면·시드용: 살아 있는 프로젝트 전체
export async function listAllProjects(ctx: DbContext): Promise<ProjectRecord[]> {
  const all: ProjectRecord[] = [];
  let key: Record<string, unknown> | undefined;
  do {
    const { items, lastEvaluatedKey } = await queryIndex(ctx, LIST_GSI1PK, {
      exclusiveStartKey: key,
    });
    all.push(...items.map(toRecord));
    key = lastEvaluatedKey;
  } while (key);
  return all;
}

// 휴지통: 최근 삭제 순
export async function listTrashedProjects(ctx: DbContext): Promise<ProjectRecord[]> {
  const all: ProjectRecord[] = [];
  let key: Record<string, unknown> | undefined;
  do {
    const { items, lastEvaluatedKey } = await queryIndex(ctx, TRASH_GSI1PK, {
      exclusiveStartKey: key,
    });
    all.push(...items.map(toRecord));
    key = lastEvaluatedKey;
  } while (key);
  return all;
}

export async function updateProject(
  ctx: DbContext,
  id: string,
  patch: UpdateProjectInput,
): Promise<ProjectRecord | null> {
  const current = await getProject(ctx, id);
  if (!current) return null;

  const next: ProjectRecord = {
    ...current,
    ...(patch.title !== undefined && { title: patch.title }),
    ...(patch.summary !== undefined && { summary: patch.summary }),
    ...(patch.content !== undefined && { content: patch.content }),
    ...(patch.stage !== undefined && { stage: patch.stage }),
    ...(patch.thumbnailKey !== undefined && { thumbnailKey: patch.thumbnailKey }),
    ...(patch.thumbnailUrl !== undefined && { thumbnailUrl: patch.thumbnailUrl }),
    ...(patch.sortOrder !== undefined && {
      sortOrder: Math.trunc(Number(patch.sortOrder)) || 0,
    }),
    updatedAt: ctx.now().toISOString(),
  };

  await ctx.client.send(
    new PutCommand({
      TableName: ctx.table,
      Item: toItem(next),
      // 조회와 저장 사이에 완전 삭제됐다면 되살리지 않는다
      ConditionExpression: "attribute_exists(#pk)",
      ExpressionAttributeNames: { "#pk": "pk" },
    }),
  );

  return next;
}

export async function softDeleteProject(
  ctx: DbContext,
  id: string,
): Promise<boolean> {
  const current = await getProject(ctx, id);
  if (!current) return false;
  const now = ctx.now().toISOString();
  await ctx.client.send(
    new PutCommand({
      TableName: ctx.table,
      Item: toItem({ ...current, deletedAt: now, updatedAt: now }),
      ConditionExpression: "attribute_exists(#pk)",
      ExpressionAttributeNames: { "#pk": "pk" },
    }),
  );
  return true;
}

export async function restoreProject(ctx: DbContext, id: string): Promise<boolean> {
  const current = await getProject(ctx, id);
  if (!current) return false;
  await ctx.client.send(
    new PutCommand({
      TableName: ctx.table,
      Item: toItem({ ...current, deletedAt: null, updatedAt: ctx.now().toISOString() }),
      ConditionExpression: "attribute_exists(#pk)",
      ExpressionAttributeNames: { "#pk": "pk" },
    }),
  );
  return true;
}

// 완전 삭제: 프로젝트 + 요구사항 + 첨부 항목을 한 번에 지운다 (S3 객체는 호출부가 정리)
export async function purgeProject(ctx: DbContext, id: string): Promise<boolean> {
  if (!isValidId(id)) return false;
  const current = await getProject(ctx, id);
  if (!current) return false;

  const children: Item[] = [];
  let key: Record<string, unknown> | undefined;
  do {
    const out = await ctx.client.send(
      new QueryCommand({
        TableName: ctx.table,
        KeyConditionExpression: "#pk = :pk",
        ExpressionAttributeNames: { "#pk": "pk" },
        ExpressionAttributeValues: { ":pk": projectPk(id) },
        ...(key ? { ExclusiveStartKey: key } : {}),
      }),
    );
    children.push(...((out.Items as Item[] | undefined) ?? []));
    key = out.LastEvaluatedKey as Record<string, unknown> | undefined;
  } while (key);

  // BatchWrite는 요청당 25건까지
  const requests = children
    .map((item) => ({
      DeleteRequest: { Key: { pk: item.pk as string, sk: item.sk as string } },
    }));
  for (let i = 0; i < requests.length; i += 25) {
    const batch = requests.slice(i, i + 25);
    let pending = batch;
    // UnprocessedItems는 최대 3번까지 재시도
    for (let attempt = 0; attempt < 3 && pending.length > 0; attempt += 1) {
      const out = await ctx.client.send(
        new BatchWriteCommand({ RequestItems: { [ctx.table]: pending } }),
      );
      const unprocessed = (
        out.UnprocessedItems as Record<string, typeof pending> | undefined
      )?.[ctx.table];
      pending = unprocessed ?? [];
    }
  }

  // 위에서 프로젝트 항목까지 지웠지만, 확실히 하기 위해 한 번 더 (조건 없음)
  await ctx.client.send(
    new DeleteCommand({
      TableName: ctx.table,
      Key: { pk: projectPk(id), sk: PROJECT_META_SK },
    }),
  );

  return true;
}
