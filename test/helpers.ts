import { createDb, type Db } from "../src/lib/db/index";
import { FakeDynamo } from "./fake-dynamo";

// 저장소 계층 테스트 공통 준비물: 인메모리 DynamoDB + 멈춰 있는 시계
export interface TestClock {
  now: () => Date;
  set: (iso: string) => void;
  advance: (ms: number) => void;
}

export function setup(initial = "2026-12-15T00:00:00.000Z"): {
  db: Db;
  fake: FakeDynamo;
  clock: TestClock;
} {
  const fake = new FakeDynamo();
  let current = new Date(initial);
  const db = createDb({
    client: fake,
    table: "gomguknote-test",
    now: () => current,
  });
  const clock: TestClock = {
    now: () => current,
    set: (iso) => {
      current = new Date(iso);
    },
    advance: (ms) => {
      current = new Date(current.getTime() + ms);
    },
  };
  return { db, fake, clock };
}
