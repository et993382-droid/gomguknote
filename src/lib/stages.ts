// 진행 단계 정의 — 클라이언트 컴포넌트에서도 안전하게 import 하도록 Prisma 의존 X

export type StageKey =
  | "imagination"
  | "research"
  | "requirements"
  | "design"
  | "experiment"
  | "complete";

export const STAGES = [
  { key: "imagination", label: "상상", emoji: "💭" },
  { key: "research", label: "조사", emoji: "🔍" },
  { key: "requirements", label: "요구사항 정의", emoji: "📋" },
  { key: "design", label: "설계", emoji: "📐" },
  { key: "experiment", label: "실험", emoji: "🧪" },
  { key: "complete", label: "완료", emoji: "🚀" },
] as const;

export type StageInfo = (typeof STAGES)[number];

export const STAGE_MAP = Object.fromEntries(
  STAGES.map((s) => [s.key, s]),
) as Record<StageKey, StageInfo>;

export function stageLabel(key: StageKey): string {
  return STAGE_MAP[key]?.label ?? key;
}

export function stageEmoji(key: StageKey): string {
  return STAGE_MAP[key]?.emoji ?? "•";
}

export function stageIndex(key: StageKey): number {
  return STAGES.findIndex((s) => s.key === key);
}

export const STAGE_KEYS: StageKey[] = STAGES.map((s) => s.key);
