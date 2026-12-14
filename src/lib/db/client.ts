import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";

// 저장소 계층이 쓰는 최소 인터페이스.
// 실제 클라이언트(DynamoDBDocumentClient)와 테스트용 인메모리 목이 같은 모양을 만족한다.
export interface DocCommand {
  readonly constructor: { readonly name: string };
  readonly input: unknown;
}

export type DocResult = Record<string, unknown>;

export interface DocClient {
  send(command: DocCommand): Promise<DocResult>;
}

export const DEFAULT_REGION = "ap-northeast-2";
export const DEFAULT_TABLE = "gomguknote-dev";

const globalForDb = globalThis as unknown as {
  __gomguknoteDocClient?: DocClient;
};

// 로컬 개발에서는 DynamoDB Local(DYNAMODB_ENDPOINT=http://localhost:8000),
// Lambda에서는 실행 역할(environment credentials)을 그대로 쓴다.
export function createDocClient(): DocClient {
  const endpoint = process.env.DYNAMODB_ENDPOINT?.trim();
  const base = new DynamoDBClient({
    region: process.env.AWS_REGION ?? DEFAULT_REGION,
    ...(endpoint ? { endpoint } : {}),
  });
  const doc = DynamoDBDocumentClient.from(base, {
    marshallOptions: {
      // undefined는 저장하지 않는다 (선택 필드는 null로 명시)
      removeUndefinedValues: true,
    },
  });
  // SDK 타입과 저장소 계층의 좁은 인터페이스가 구조적으로 맞지 않아 한 번만 캐스팅한다.
  return doc as unknown as DocClient;
}

export function getDocClient(): DocClient {
  return (globalForDb.__gomguknoteDocClient ??= createDocClient());
}

export function tableName(): string {
  return process.env.TABLE_NAME?.trim() || process.env.DYNAMODB_TABLE?.trim() || DEFAULT_TABLE;
}
