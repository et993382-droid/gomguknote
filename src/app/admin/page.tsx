import Link from "next/link";
import { db } from "@/lib/db";
import { StageBadge } from "@/components/StageBadge";
import { AdminProjectActions } from "@/components/AdminProjectActions";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const projects = await db.projects.listAll();

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">프로젝트 관리</h1>
        <Link
          href="/admin/projects/new"
          className="shrink-0 whitespace-nowrap rounded-lg bg-coral-600 px-4 py-2 text-sm font-semibold text-white hover:bg-coral-700"
        >
          + 새 프로젝트
        </Link>
      </div>

      <div className="bg-white/85 rounded-2xl border border-line shadow-card divide-y divide-line/70">
        {projects.length === 0 ? (
          <p className="p-6 text-ink-500">프로젝트가 없습니다.</p>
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
                <div className="text-sm text-ink-500 truncate">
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
