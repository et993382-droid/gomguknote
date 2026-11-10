import { prisma } from "@/lib/prisma";
import { StageBadge } from "@/components/StageBadge";
import { TrashActions } from "@/components/TrashActions";

export const dynamic = "force-dynamic";

export default async function TrashPage() {
  const projects = await prisma.project.findMany({
    where: { deletedAt: { not: null } },
    orderBy: { deletedAt: "desc" },
  });

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">휴지통</h1>
      <div className="bg-white rounded-2xl border border-gomguk-200 divide-y divide-gomguk-100">
        {projects.length === 0 ? (
          <p className="p-6 text-gomguk-500">휴지통이 비어 있습니다.</p>
        ) : (
          projects.map((p) => (
            <div
              key={p.id}
              className="p-4 flex items-center justify-between gap-4"
            >
              <div className="min-w-0">
                <div className="font-semibold truncate">{p.title}</div>
                <div className="text-sm text-gomguk-500 truncate">
                  {p.summary}
                </div>
                <div className="mt-1 flex items-center gap-2">
                  <StageBadge stage={p.stage} />
                  <span className="text-xs text-gomguk-400">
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
