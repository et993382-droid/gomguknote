import type { DocClient, DocCommand } from "../src/lib/db/client";

// 테스트용 인메모리 DynamoDB(DocumentClient) 목.
// 저장소 계층이 실제로 보내는 명령(Put/Get/Query/BatchWrite/Delete)만 해석한다.
// 실제 서비스와 같은 키 구조·정렬·Limit/LastEvaluatedKey 동작을 흉내 낸다.

type Item = Record<string, unknown>;
type Map_ = Record<string, unknown>;

export class ConditionalCheckFailedException extends Error {
  constructor(message = "The conditional request failed") {
    super(message);
    this.name = "ConditionalCheckFailedException";
  }
}

export class FakeDynamo implements DocClient {
  readonly items = new Map<string, Item>();
  readonly calls: string[] = [];

  private keyOf(item: Item): string {
    return `${String(item.pk)}\u0000${String(item.sk)}`;
  }

  async send(command: DocCommand): Promise<Record<string, unknown>> {
    const name = command.constructor.name;
    const input = command.input as Map_;
    this.calls.push(name);
    switch (name) {
      case "PutCommand":
        return this.putItem(input);
      case "GetCommand":
        return this.getItem(input);
      case "DeleteCommand":
        return this.deleteItem(input);
      case "QueryCommand":
        return this.query(input);
      case "BatchWriteCommand":
        return this.batchWrite(input);
      default:
        throw new Error(`FakeDynamo: 지원하지 않는 명령 ${name}`);
    }
  }

  seed(item: Item) {
    this.items.set(this.keyOf(item), { ...item });
  }

  all(): Item[] {
    return [...this.items.values()];
  }

  private putItem(input: Map_): Record<string, unknown> {
    const item = input.Item as Item;
    const exists = this.items.has(this.keyOf(item));
    this.checkCondition(input.ConditionExpression as string | undefined, input.ExpressionAttributeNames as Map_ | undefined, exists);
    this.items.set(this.keyOf(item), { ...item });
    return {};
  }

  private checkCondition(
    expression: string | undefined,
    names: Map_ | undefined,
    exists: boolean,
  ) {
    if (!expression) return;
    const resolved = expression
      .replace(/#(\w+)/g, (_, n: string) => String(names?.[`#${n}`] ?? n))
      .trim();
    if (resolved === "attribute_not_exists(pk)" && exists) {
      throw new ConditionalCheckFailedException();
    }
    if (resolved === "attribute_exists(pk)" && !exists) {
      throw new ConditionalCheckFailedException();
    }
  }

  private getItem(input: Map_): Record<string, unknown> {
    const key = input.Key as Item;
    const item = this.items.get(this.keyOf(key));
    return item ? { Item: { ...item } } : {};
  }

  private deleteItem(input: Map_): Record<string, unknown> {
    this.items.delete(this.keyOf(input.Key as Item));
    return {};
  }

  private batchWrite(input: Map_): Record<string, unknown> {
    const requestItems = input.RequestItems as Record<string, Array<Map_>>;
    for (const requests of Object.values(requestItems ?? {})) {
      for (const request of requests) {
        const del = request.DeleteRequest as { Key: Item } | undefined;
        if (del) this.items.delete(this.keyOf(del.Key));
        const put = request.PutRequest as { Item: Item } | undefined;
        if (put) this.items.set(this.keyOf(put.Item), { ...put.Item });
      }
    }
    return { UnprocessedItems: {} };
  }

  private query(input: Map_): Record<string, unknown> {
    const indexName = input.IndexName as string | undefined;
    const names = (input.ExpressionAttributeNames as Map_ | undefined) ?? {};
    const values = (input.ExpressionAttributeValues as Map_ | undefined) ?? {};
    const rangeAttr = indexName ? "gsi1sk" : "sk";

    let rows = this.all().filter((item) =>
      matchesKeyCondition(item, input.KeyConditionExpression as string, names, values),
    );

    if (input.FilterExpression) {
      rows = rows.filter((item) =>
        matchesFilter(item, input.FilterExpression as string, names, values),
      );
    }

    rows.sort((a, b) =>
      String(a[rangeAttr] ?? "").localeCompare(String(b[rangeAttr] ?? "")),
    );
    if (input.ScanIndexForward === false) rows.reverse();

    const startKey = input.ExclusiveStartKey as Item | undefined;
    if (startKey) {
      const idx = rows.findIndex(
        (item) => item.pk === startKey.pk && item.sk === startKey.sk,
      );
      rows = idx >= 0 ? rows.slice(idx + 1) : rows;
    }

    const limit = typeof input.Limit === "number" ? input.Limit : rows.length;
    const page = rows.slice(0, limit);

    const result: Record<string, unknown> = {};
    if (input.Select !== "COUNT") {
      const projection = input.ProjectionExpression as string | undefined;
      const fields = projection
        ? projection.split(",").map((p) => p.trim().replace(/^#/, ""))
        : null;
      result.Items = page.map((item) => {
        if (!fields) return { ...item };
        const picked: Item = {};
        for (const field of fields) {
          const actual = String(names[`#${field}`] ?? field);
          if (actual in item) picked[actual] = item[actual];
        }
        // 키 속성은 DynamoDB가 항상 돌려준다
        picked.pk = item.pk;
        picked.sk = item.sk;
        return picked;
      });
    }
    result.Count = page.length;
    result.ScannedCount = page.length;
    if (page.length > 0 && rows.length > page.length) {
      const last = page[page.length - 1]!;
      result.LastEvaluatedKey = indexName
        ? { pk: last.pk, sk: last.sk, gsi1pk: last.gsi1pk, gsi1sk: last.gsi1sk }
        : { pk: last.pk, sk: last.sk };
    }
    return result;
  }
}

function resolveValue(token: string, values: Map_): unknown {
  const trimmed = token.trim();
  if (!trimmed.startsWith(":")) throw new Error(`FakeDynamo: 값 토큰이 아님 ${token}`);
  return values[trimmed];
}

function resolveName(token: string, names: Map_): string {
  const trimmed = token.trim();
  if (!trimmed.startsWith("#")) return trimmed;
  const actual = names[trimmed];
  if (typeof actual !== "string") throw new Error(`FakeDynamo: 이름 토큰 없음 ${token}`);
  return actual;
}

// "#g = :g" / "begins_with(#sk, :sk)" / "#pk = :pk AND begins_with(#sk, :sk)"
function matchesKeyCondition(
  item: Item,
  expression: string,
  names: Map_,
  values: Map_,
): boolean {
  return expression.split(/\s+AND\s+/).every((part) => {
    const trimmed = part.trim();
    const begins = /^begins_with\(\s*([^,]+),\s*([^)]+)\)$/.exec(trimmed);
    if (begins) {
      const attr = resolveName(begins[1]!, names);
      const prefix = resolveValue(begins[2]!, values);
      return typeof item[attr] === "string" && (item[attr] as string).startsWith(String(prefix));
    }
    const eq = /^([^=]+)=(.+)$/.exec(trimmed);
    if (eq) {
      const attr = resolveName(eq[1]!, names);
      return item[attr] === resolveValue(eq[2]!, values);
    }
    throw new Error(`FakeDynamo: 해석할 수 없는 키 조건 ${part}`);
  });
}

// FilterExpression은 단순 비교(=, <>)와 attribute_exists/not_exists만 지원
function matchesFilter(
  item: Item,
  expression: string,
  names: Map_,
  values: Map_,
): boolean {
  return expression.split(/\s+AND\s+/).every((part) => {
    const trimmed = part.trim();
    const notExists = /^attribute_not_exists\(\s*([^)]+)\)$/.exec(trimmed);
    if (notExists) return !(resolveName(notExists[1]!, names) in item);
    const exists = /^attribute_exists\(\s*([^)]+)\)$/.exec(trimmed);
    if (exists) return resolveName(exists[1]!, names) in item;
    const ne = /^([^<>=!]+)<>(.+)$/.exec(trimmed);
    if (ne) return item[resolveName(ne[1]!, names)] !== resolveValue(ne[2]!, values);
    const eq = /^([^<>=!]+)=(.+)$/.exec(trimmed);
    if (eq) return item[resolveName(eq[1]!, names)] === resolveValue(eq[2]!, values);
    throw new Error(`FakeDynamo: 해석할 수 없는 필터 ${part}`);
  });
}
