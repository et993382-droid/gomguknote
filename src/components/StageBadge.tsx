import { STAGE_MAP } from "@/lib/stages";
import type { StageKey } from "@/lib/types";

const STAGE_DOT: Record<StageKey, string> = {
  imagination: "bg-mist-400",
  research: "bg-mist-600",
  requirements: "bg-honey-400",
  design: "bg-honey-600",
  experiment: "bg-coral-400",
  complete: "bg-coral-600",
};

export function StageBadge({ stage }: { stage: StageKey }) {
  const info = STAGE_MAP[stage];
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white/80 px-2.5 py-1 text-[11px] font-semibold leading-none text-ink-600">
      <span className={`h-1.5 w-1.5 rounded-full ${STAGE_DOT[stage] ?? "bg-ink-300"}`} aria-hidden="true" />
      {info?.label ?? stage}
    </span>
  );
}
