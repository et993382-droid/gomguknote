import {
  CreateTableCommand,
  DynamoDBClient,
  ResourceInUseException,
  waitUntilTableExists,
} from "@aws-sdk/client-dynamodb";
import { GSI1_NAME, LIST_GSI1PK } from "../src/lib/db/keys";
import { DEFAULT_REGION, tableName } from "../src/lib/db/client";

// 테이블을 직접 만든다. sam deploy 를 쓰면 같은 정의(테이블 + gsi1)가
// template.yaml 로 이미 만들어지므로 이 스크립트는 주로 로컬 개발용이다.
//
//   DYNAMODB_ENDPOINT=http://localhost:8000 npm run db:create-table
//
// 같은 이름의 테이블이 이미 있으면 아무 것도 하지 않는다.

async function main() {
  const endpoint = process.env.DYNAMODB_ENDPOINT?.trim();
  const client = new DynamoDBClient({
    region: process.env.AWS_REGION ?? DEFAULT_REGION,
    ...(endpoint ? { endpoint } : {}),
  });
  const name = tableName();

  try {
    await client.send(
      new CreateTableCommand({
        TableName: name,
        BillingMode: "PAY_PER_REQUEST",
        AttributeDefinitions: [
          { AttributeName: "pk", AttributeType: "S" },
          { AttributeName: "sk", AttributeType: "S" },
          { AttributeName: "gsi1pk", AttributeType: "S" },
          { AttributeName: "gsi1sk", AttributeType: "S" },
        ],
        KeySchema: [
          { AttributeName: "pk", KeyType: "HASH" },
          { AttributeName: "sk", KeyType: "RANGE" },
        ],
        GlobalSecondaryIndexes: [
          {
            IndexName: GSI1_NAME,
            KeySchema: [
              { AttributeName: "gsi1pk", KeyType: "HASH" },
              { AttributeName: "gsi1sk", KeyType: "RANGE" },
            ],
            Projection: { ProjectionType: "ALL" },
          },
        ],
      }),
    );
    await waitUntilTableExists({ client, maxWaitTime: 60 }, { TableName: name });
    console.log(`[db] 테이블 생성됨: ${name}${endpoint ? ` (${endpoint})` : ""}`);
  } catch (error) {
    if (error instanceof ResourceInUseException) {
      console.log(`[db] 이미 있는 테이블입니다: ${name}`);
      return;
    }
    throw error;
  }

  console.log(`[db] 목록 인덱스 파티션 키: ${LIST_GSI1PK}`);
}

main().catch((error) => {
  console.error("[db] 실패:", error);
  process.exit(1);
});
