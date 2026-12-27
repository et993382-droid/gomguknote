import { db } from "@/lib/db";
import { StageBadge } from "@/components/StageBadge";
import { TrashActions } from "@/components/TrashActions";

export const dynamic = "force-dynamic";

export default async function TrashPage() {
  const projects = await db.projects.listTrash();

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">휴지통</h1>
      <div className="bg-white/85 rounded-2xl border border-line shadow-card divide-y divide-line/70">
        {projects.length === 0 ? (
          <p className="p-6 text-ink-500">휴지통이 비어 있습니다.</p>
        ) : (
          projects.map((p) => (
            <div
              key={p.id}
              className="p-4 flex items-center justify-between gap-4"
            >
              <div className="min-w-0">
                <div className="font-semibold truncate">{p.title}</div>
                <div className="text-sm text-ink-500 truncate">
                  {p.summary}
                </div>
                <div className="mt-1 flex items-center gap-2">
                  <StageBadge stage={p.stage} />
                  <span className="text-xs text-ink-400">
                    삭제:{" "}
                    {p.deletedAt
                      ? new Date(p.deletedAt).toLocaleDateString("ko-KR")
                      : ""}
                  </span>
                </div>
              </div>
              <TrashActions projectId={p.id} />
            </div>
          ))
        )}
      </div>
    </div>
  );
}
