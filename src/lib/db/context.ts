import type { DocClient } from "./client";

// 저장소 함수들이 공유하는 실행 컨텍스트.
// 테스트에서는 목 클라이언트와 고정 시계를 넣어 같은 코드를 그대로 돌린다.
export interface DbContext {
  readonly client: DocClient;
  readonly table: string;
  now: () => Date;
}

export interface DbQueryMetrics {
  itemCount: number;
  scannedCount: number;
  lastEvaluatedKey?: Record<string, unknown>;
}
