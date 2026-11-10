import { prisma } from "@/lib/prisma";
import { isS3Configured, getSignedDownloadUrl } from "@/lib/s3";
import { ProjectCard } from "@/components/ProjectCard";
import { Pagination } from "@/components/Pagination";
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

  const [total, projects] = await Promise.all([
    prisma.project.count({ where: { deletedAt: null } }),
    prisma.project.findMany({
      where: { deletedAt: null },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);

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

  return (
    <div>
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold mb-1">🍲 곰국노트</h1>
        <p className="text-gomguk-600">끓일수록 깊어지는 아이디어 기록장</p>
      </div>

      {items.length === 0 ? (
        <div className="text-center text-gomguk-600 py-20">
          아직 기록된 아이디어가 없어요.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((it) => (
            <ProjectCard key={it.id} item={it} />
          ))}
        </div>
      )}

      <Pagination current={page} total={totalPages} />
    </div>
  );
}
