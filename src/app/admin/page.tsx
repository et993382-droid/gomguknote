import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { StageBadge } from "@/components/StageBadge";
import { AdminProjectActions } from "@/components/AdminProjectActions";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const projects = await prisma.project.findMany({
    where: { deletedAt: null },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">프로젝트 관리</h1>
        <Link
          href="/admin/projects/new"
          className="px-4 py-2 rounded-lg bg-gomguk-500 text-white hover:bg-gomguk-600"
        >
          + 새 프로젝트
        </Link>
      </div>

      <div className="bg-white rounded-2xl border border-gomguk-200 divide-y divide-gomguk-100">
        {projects.length === 0 ? (
          <p className="p-6 text-gomguk-500">프로젝트가 없습니다.</p>
        ) : (
          projects.map((p) => (
            <div
              key={p.id}
              className="p-4 flex items-center justify-between gap-4"
            >
              <div className="min-w-0">
                <Link
                  href={`/projects/${p.id}`}
                  className="font-semibold hover:underline truncate block"
                >
                  {p.title}
                </Link>
                <div className="text-sm text-gomguk-500 truncate">
                  {p.summary}
                </div>
                <div className="mt-1">
                  <StageBadge stage={p.stage} />
                </div>
              </div>
              <AdminProjectActions projectId={p.id} />
            </div>
          ))
        )}
      </div>
    </div>
  );
}
