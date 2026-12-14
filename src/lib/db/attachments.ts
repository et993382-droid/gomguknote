import { DeleteCommand, GetCommand, PutCommand } from "@aws-sdk/lib-dynamodb";
import { randomUUID } from "crypto";
import type { AttachmentKind, AttachmentRecord } from "../models";
import type { DbContext } from "./context";
import { ATTACHMENT_SK_PREFIX, attachmentSk, isValidId, projectPk } from "./keys";
import { queryChildren, type Item } from "./query";

export interface CreateAttachmentInput {
  name: string;
  type: AttachmentKind;
  filePath?: string | null;
  externalUrl?: string | null;
  fileSize?: number | null;
}

function toRecord(item: Item): AttachmentRecord {
  return {
    id: String(item.id),
    projectId: String(item.projectId ?? ""),
    name: String(item.name ?? ""),
    type: (item.type as AttachmentKind | undefined) ?? "file",
    filePath: (item.filePath as string | null | undefined) ?? null,
    externalUrl: (item.externalUrl as string | null | undefined) ?? null,
    fileSize: item.fileSize === null || item.fileSize === undefined ? null : Number(item.fileSize),
    createdAt: String(item.createdAt ?? ""),
    deletedAt: (item.deletedAt as string | null | undefined) ?? null,
  };
}

function toItem(record: AttachmentRecord): Item {
  return {
    pk: projectPk(record.projectId),
    sk: attachmentSk(record.id),
    ...record,
  };
}

// 첨부 목록: 기본은 살아 있는 항목만 (createdAt asc)
export async function listAttachments(
  ctx: DbContext,
  projectId: string,
  options: { includeDeleted?: boolean } = {},
): Promise<AttachmentRecord[]> {
  if (!isValidId(projectId)) return [];
  const items = await queryChildren(ctx, projectPk(projectId), ATTACHMENT_SK_PREFIX);
  return items
    .map(toRecord)
    .filter((a) => (options.includeDeleted ? true : !a.deletedAt))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export async function createAttachment(
  ctx: DbContext,
  projectId: string,
  input: CreateAttachmentInput,
): Promise<AttachmentRecord> {
  const record: AttachmentRecord = {
    id: randomUUID(),
    projectId,
    name: input.name,
    type: input.type,
    filePath: input.type === "file" ? (input.filePath ?? null) : null,
    externalUrl: input.type === "link" ? (input.externalUrl ?? null) : null,
    fileSize: input.fileSize ?? null,
    createdAt: ctx.now().toISOString(),
    deletedAt: null,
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

export async function getAttachment(
  ctx: DbContext,
  projectId: string,
  attachmentId: string,
): Promise<AttachmentRecord | null> {
  if (!isValidId(projectId) || !isValidId(attachmentId)) return null;
  const out = await ctx.client.send(
    new GetCommand({
      TableName: ctx.table,
      Key: { pk: projectPk(projectId), sk: attachmentSk(attachmentId) },
    }),
  );
  const item = out.Item as Item | undefined;
  return item ? toRecord(item) : null;
}

// 소프트 삭제 (S3 객체는 호출부가 정리)
export async function softDeleteAttachment(
  ctx: DbContext,
  projectId: string,
  attachmentId: string,
): Promise<AttachmentRecord | null> {
  const current = await getAttachment(ctx, projectId, attachmentId);
  if (!current) return null;
  const next: AttachmentRecord = { ...current, deletedAt: ctx.now().toISOString() };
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

export async function deleteAttachmentItem(
  ctx: DbContext,
  projectId: string,
  attachmentId: string,
): Promise<boolean> {
  if (!isValidId(projectId) || !isValidId(attachmentId)) return false;
  await ctx.client.send(
    new DeleteCommand({
      TableName: ctx.table,
      Key: { pk: projectPk(projectId), sk: attachmentSk(attachmentId) },
    }),
  );
  return true;
}
