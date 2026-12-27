import Link from "next/link";
import { StageBadge } from "./StageBadge";
import { stageIndex } from "@/lib/stages";
import type { ProjectListItem } from "@/lib/types";

function NoteGlyph() {
  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-paper-100">
      <div className="dot-grid absolute inset-0 opacity-60" aria-hidden="true" />
      <div
        className="absolute -right-8 -top-10 h-32 w-32 rounded-full bg-coral-100/70 blur-2xl"
        aria-hidden="true"
      />
      <div
        className="absolute -bottom-10 -left-6 h-32 w-32 rounded-full bg-mist-100/70 blur-2xl"
        aria-hidden="true"
      />
      <svg
        viewBox="0 0 200 120"
        className="relative h-[74%] w-auto drop-shadow-sm transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:rotate-[-1deg]"
        aria-hidden="true"
      >
        <rect x="38" y="18" width="124" height="86" rx="12" fill="#fffdf9" stroke="#e8ddcf" />
        <rect x="52" y="34" width="38" height="5" rx="2.5" fill="#e77d69" opacity="0.85" />
        <rect x="52" y="46" width="86" height="4" rx="2" fill="#e5d8c6" />
        <rect x="52" y="56" width="68" height="4" rx="2" fill="#e5d8c6" />
        <rect x="52" y="66" width="78" height="4" rx="2" fill="#e5d8c6" />
        <path
          d="M52 88 C 72 70, 88 92, 106 76 S 132 66, 148 70"
          fill="none"
          stroke="#6478cf"
          strokeWidth="2"
          strokeDasharray="1 4"
          strokeLinecap="round"
        />
        <circle cx="148" cy="70" r="4" fill="#de634d" />
        <circle cx="148" cy="70" r="8" fill="none" stroke="#de634d" strokeOpacity="0.35" />
      </svg>
    </div>
  );
}

export function ProjectCard({
  item,
  index,
}: {
  item: ProjectListItem;
  index?: number;
}) {
  const step = stageIndex(item.stage);
  return (
    <Link
      href={`/projects/${item.id}`}
      className="card-hover group flex h-full flex-col overflow-hidden rounded-[22px] border border-line bg-white/85 shadow-card hover:border-coral-200"
    >
      <div className="relative aspect-[16/9] overflow-hidden bg-paper-100">
        {item.thumbnailUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.thumbnailUrl}
            alt={item.title}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <NoteGlyph />
        )}
        {typeof index === "number" && (
          <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full border border-line/80 bg-paper-50/90 px-2.5 py-1 font-mono text-[10px] font-semibold tracking-[0.14em] text-ink-500 backdrop-blur-sm">
            NOTE {String(index).padStart(2, "0")}
          </span>
        )}
        <span className="absolute bottom-3 right-3 rounded-full bg-white/85 px-2 py-1 font-mono text-[10px] font-semibold tracking-wider text-ink-400 backdrop-blur-sm">
          {step >= 0 ? String(step + 1).padStart(2, "0") : "00"} / 06
        </span>
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="mb-2 flex items-center justify-between gap-2">
          <StageBadge stage={item.stage} />
        </div>
        <h3 className="break-keep text-[17px] font-bold leading-snug tracking-tight text-ink-900 line-clamp-2 group-hover:text-coral-700">
          {item.title}
        </h3>
        <p className="mt-1.5 break-keep text-sm leading-relaxed text-ink-500 line-clamp-2">
          {item.summary}
        </p>
        <div className="mt-auto flex items-center justify-between border-t border-dashed border-line pt-3.5 text-[11px] font-medium text-ink-400">
          <span>R&amp;D 기록</span>
          <span className="inline-flex items-center gap-1 font-semibold text-coral-600">
            읽어 보기
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" fill="none" aria-hidden="true">
              <path d="M3 8h9M8.5 4.5 12 8l-3.5 3.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </div>
      </div>
    </Link>
  );
}
