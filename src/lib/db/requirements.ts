import { DeleteCommand, GetCommand, PutCommand } from "@aws-sdk/lib-dynamodb";
import { randomUUID } from "crypto";
import type { RequirementRecord, RequirementStatus } from "../models";
import type { DbContext } from "./context";
import {
  REQUIREMENT_SK_PREFIX,
  isValidId,
  projectPk,
  requirementSk,
} from "./keys";
import { queryChildren, type Item } from "./query";

export interface CreateRequirementInput {
  content: string;
  status?: RequirementStatus;
  sortOrder?: number;
}

export interface UpdateRequirementInput {
  content?: string;
  status?: RequirementStatus;
  sortOrder?: number;
}

function toRecord(item: Item): RequirementRecord {
  return {
    id: String(item.id),
    projectId: String(item.projectId ?? ""),
    content: String(item.content ?? ""),
    status: (item.status as RequirementStatus | undefined) ?? "draft",
    sortOrder: Number(item.sortOrder ?? 0),
    createdAt: String(item.createdAt ?? ""),
    updatedAt: String(item.updatedAt ?? ""),
  };
}

function toItem(record: RequirementRecord): Item {
  return {
    pk: projectPk(record.projectId),
    sk: requirementSk(record.id),
    ...record,
  };
}

// 요구사항 목록: sortOrder asc → createdAt asc (Prisma 쿼리와 같은 순서)
export async function listRequirements(
  ctx: DbContext,
  projectId: string,
  options: { status?: RequirementStatus } = {},
): Promise<RequirementRecord[]> {
  if (!isValidId(projectId)) return [];
  const items = await queryChildren(ctx, projectPk(projectId), REQUIREMENT_SK_PREFIX);
  return items
    .map(toRecord)
    .filter((r) => (options.status ? r.status === options.status : true))
    .sort((a, b) => {
      if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
      return a.createdAt.localeCompare(b.createdAt);
    });
}

export async function createRequirement(
  ctx: DbContext,
  projectId: string,
  input: CreateRequirementInput,
): Promise<RequirementRecord> {
  const now = ctx.now().toISOString();
  const record: RequirementRecord = {
    id: randomUUID(),
    projectId,
    content: input.content,
    status: input.status ?? "draft",
    sortOrder: Math.trunc(Number(input.sortOrder ?? 0)) || 0,
    createdAt: now,
    updatedAt: now,
  };
  await ctx.client.send(
    new PutCommand({
      TableName: ctx.table,
      Item: toItem(record),
      ConditionExpression: "attribute_not_exists(#pk)",
      ExpressionAttributeNames: { "#pk": "pk" },
    }),
  );
  return record;
}

export async function getRequirement(
  ctx: DbContext,
  projectId: string,
  requirementId: string,
): Promise<RequirementRecord | null> {
  if (!isValidId(projectId) || !isValidId(requirementId)) return null;
  const out = await ctx.client.send(
    new GetCommand({
      TableName: ctx.table,
      Key: { pk: projectPk(projectId), sk: requirementSk(requirementId) },
    }),
  );
  const item = out.Item as Item | undefined;
  // 파티션이 프로젝트별이라 projectId 검사는 키 조회로 이미 끝났다
  return item ? toRecord(item) : null;
}

export async function updateRequirement(
  ctx: DbContext,
  projectId: string,
  requirementId: string,
  patch: UpdateRequirementInput,
): Promise<RequirementRecord | null> {
  const current = await getRequirement(ctx, projectId, requirementId);
  if (!current) return null;
  const next: RequirementRecord = {
    ...current,
    ...(patch.content !== undefined && { content: patch.content }),
    ...(patch.status !== undefined && { status: patch.status }),
    ...(patch.sortOrder !== undefined && {
      sortOrder: Math.trunc(Number(patch.sortOrder)) || 0,
    }),
    updatedAt: ctx.now().toISOString(),
  };
  await ctx.client.send(
    new PutCommand({
      TableName: ctx.table,
      Item: toItem(next),
      ConditionExpression: "attribute_exists(#pk)",
      ExpressionAttributeNames: { "#pk": "pk" },
    }),
  );
  return next;
}

export async function deleteRequirement(
  ctx: DbContext,
  projectId: string,
  requirementId: string,
): Promise<boolean> {
  const current = await getRequirement(ctx, projectId, requirementId);
  if (!current) return false;
  await ctx.client.send(
    new DeleteCommand({
      TableName: ctx.table,
      Key: { pk: projectPk(projectId), sk: requirementSk(requirementId) },
    }),
  );
  return true;
}
