import { STAGE_MAP } from "@/lib/stages";
import type { StageKey } from "@/lib/types";

export function StageBadge({ stage }: { stage: StageKey }) {
  const info = STAGE_MAP[stage];
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full bg-gomguk-100 text-gomguk-700">
      <span>{info?.emoji ?? "•"}</span>
      <span>{info?.label ?? stage}</span>
    </span>
  );
}
