import { STAGES, stageIndex } from "@/lib/stages";
import type { StageKey } from "@/lib/types";

export function StageProgress({ stage }: { stage: StageKey }) {
  const idx = stageIndex(stage);
  return (
    <div className="overflow-x-auto">
      <div className="flex items-center gap-1 text-xs whitespace-nowrap">
        {STAGES.map((s, i) => (
          <div key={s.key} className="flex items-center gap-1">
            <span
              className={`px-2 py-1 rounded-full ${
                i <= idx
                  ? "bg-gomguk-500 text-white"
                  : "bg-gomguk-100 text-gomguk-600"
              }`}
            >
              {s.emoji} {s.label}
            </span>
            {i < STAGES.length - 1 && (
              <span className="text-gomguk-400">→</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
