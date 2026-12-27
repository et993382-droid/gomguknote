import { db } from "@/lib/db";
import { isS3Configured, getSignedDownloadUrl } from "@/lib/s3";
import { ProjectCard } from "@/components/ProjectCard";
import { Pagination } from "@/components/Pagination";
import { ResearchMindMap } from "@/components/ResearchMindMap";
import { countResearchNodes } from "@/lib/research-map";
import type { ProjectListItem } from "@/lib/types";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 9;

async function resolveThumbnail(
  key: string | null,
  url: string | null,
): Promise<string | null> {
  if (key && isS3Configured()) {
    try {
      return await getSignedDownloadUrl(key, 3600);
    } catch {
      return null;
    }
  }
  return url ?? null;
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: { page?: string };
}) {
  const page = Math.max(1, parseInt(searchParams.page ?? "1", 10) || 1);

  const { items: projects, total } = await db.projects.list({ page, pageSize: PAGE_SIZE });

  const items: ProjectListItem[] = await Promise.all(
    projects.map(async (p) => ({
      id: p.id,
      title: p.title,
      summary: p.summary,
      thumbnailUrl: await resolveThumbnail(p.thumbnailKey, p.thumbnailUrl),
      stage: p.stage,
      sortOrder: p.sortOrder,
    })),
  );

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const mapStats = countResearchNodes();

  return (
    <div>
      {/* ── 히어로 ─────────────────────────────────────────── */}
      <div className="mb-6 flex flex-col gap-4 sm:mb-7 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="eyebrow flex items-center gap-2">
            <span className="inline-block h-px w-6 bg-coral-400" />
            Gomguk Note · R&amp;D Archive
          </p>
          <h1 className="mt-2 break-keep text-[28px] font-extrabold leading-tight tracking-tight text-ink-900 sm:text-[34px]">
            끓일수록 깊어지는 <span className="text-coral-600">아이디어 기록장</span>
          </h1>
          <p className="mt-2 max-w-2xl break-keep text-sm leading-relaxed text-ink-500 sm:text-[15px]">
            상상에서 완료까지 6단계로 굴려 가는 사이드 프로젝트 노트. 오늘은 AIoT 연구 지도에서 시작해 보세요.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-5 sm:gap-7">
          <div>
            <p className="font-mono text-2xl font-extrabold leading-none tracking-tight text-ink-900">
              {mapStats.total}
            </p>
            <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-400">
              Map nodes
            </p>
          </div>
          <span className="h-9 w-px bg-line" aria-hidden="true" />
          <div>
            <p className="font-mono text-2xl font-extrabold leading-none tracking-tight text-ink-900">
              {total}
            </p>
            <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-400">
              Notes
            </p>
          </div>
        </div>
      </div>

      {/* ── 은선's research — AIoT 마인드맵 ─────────────────── */}
      <ResearchMindMap />

      {/* ── 기록 노트 ──────────────────────────────────────── */}
      <section id="notes" className="mt-14 scroll-mt-24 sm:mt-16">
        <div className="mb-5 flex items-end justify-between gap-4 sm:mb-6">
          <div>
            <p className="eyebrow flex items-center gap-2">
              <span className="inline-block h-px w-6 bg-ink-300" />
              R&amp;D Notes
            </p>
            <h2 className="mt-1.5 text-2xl font-extrabold tracking-tight text-ink-900">기록 노트</h2>
            <p className="mt-1 break-keep text-sm text-ink-500">
              요구사항과 실험을 단계별로 쌓아 가는 프로젝트 기록{" "}
              <span className="font-semibold text-ink-700">{total}편</span>
            </p>
          </div>
          {total > 0 && (
            <p className="hidden shrink-0 font-mono text-xs tracking-[0.2em] text-ink-400 sm:block">
              {String(page).padStart(2, "0")} / {String(totalPages).padStart(2, "0")}
            </p>
          )}
        </div>

        {items.length === 0 ? (
          <div className="dot-grid flex flex-col items-center justify-center rounded-[22px] border border-dashed border-line bg-white/60 px-6 py-16 text-center">
            <svg viewBox="0 0 200 120" className="h-20 w-auto opacity-70" aria-hidden="true">
              <rect x="38" y="18" width="124" height="86" rx="12" fill="#fffdf9" stroke="#e8ddcf" />
              <rect x="52" y="38" width="42" height="5" rx="2.5" fill="#e77d69" opacity="0.7" />
              <rect x="52" y="52" width="86" height="4" rx="2" fill="#e5d8c6" />
              <rect x="52" y="64" width="64" height="4" rx="2" fill="#e5d8c6" />
            </svg>
            <p className="mt-4 text-sm font-semibold text-ink-600">아직 기록된 아이디어가 없어요.</p>
            <p className="mt-1 text-xs text-ink-400">
              관리자로 로그인해 첫 연구 노트를 남겨 보세요.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
            {items.map((it, i) => (
              <ProjectCard
                key={it.id}
                item={it}
                index={(page - 1) * PAGE_SIZE + i + 1}
              />
            ))}
          </div>
        )}

        <Pagination current={page} total={totalPages} />
      </section>
    </div>
  );
}
