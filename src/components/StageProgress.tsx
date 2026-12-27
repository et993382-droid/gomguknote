import { STAGES, stageIndex } from "@/lib/stages";
import type { StageKey } from "@/lib/types";

export function StageProgress({ stage }: { stage: StageKey }) {
  const idx = stageIndex(stage);
  return (
    <div className="overflow-x-auto no-scrollbar">
      <div className="flex items-center gap-1 text-xs whitespace-nowrap">
        {STAGES.map((s, i) => {
          const done = i < idx;
          const current = i === idx;
          return (
            <div key={s.key} className="flex items-center gap-1">
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-medium ${
                  current
                    ? "border-coral-500 bg-coral-500 text-white shadow-[0_8px_18px_-12px_rgba(222,99,77,0.9)]"
                    : done
                      ? "border-coral-200 bg-coral-50 text-coral-700"
                      : "border-line bg-white/70 text-ink-400"
                }`}
              >
                <span aria-hidden="true">{s.emoji}</span>
                {s.label}
              </span>
              {i < STAGES.length - 1 && (
                <span className={done ? "text-coral-300" : "text-ink-300"} aria-hidden="true">
                  →
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
