import { QueryCommand } from "@aws-sdk/lib-dynamodb";
import type { DbContext } from "./context";

export type Item = Record<string, unknown>;

// 한 프로젝트 파티션(pk = PROJECT#<id>) 안에서 sk 접두사로 하위 항목을 읽는다.
export async function queryChildren(
  ctx: DbContext,
  pk: string,
  skPrefix?: string,
): Promise<Item[]> {
  const all: Item[] = [];
  let key: Record<string, unknown> | undefined;
  do {
    const out = await ctx.client.send(
      new QueryCommand({
        TableName: ctx.table,
        KeyConditionExpression: skPrefix
          ? "#pk = :pk AND begins_with(#sk, :sk)"
          : "#pk = :pk",
        ExpressionAttributeNames: skPrefix
          ? { "#pk": "pk", "#sk": "sk" }
          : { "#pk": "pk" },
        ExpressionAttributeValues: skPrefix
          ? { ":pk": pk, ":sk": skPrefix }
          : { ":pk": pk },
        ...(key ? { ExclusiveStartKey: key } : {}),
      }),
    );
    all.push(...((out.Items as Item[] | undefined) ?? []));
    key = out.LastEvaluatedKey as Record<string, unknown> | undefined;
  } while (key);
  return all;
}
