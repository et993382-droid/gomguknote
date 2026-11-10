import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { isS3Configured, getSignedDownloadUrl } from "@/lib/s3";
import { StageBadge } from "@/components/StageBadge";
import { StageProgress } from "@/components/StageProgress";
import { RequirementManager } from "@/components/RequirementManager";
import { AttachmentManager } from "@/components/AttachmentManager";
import { AdminActions } from "@/components/AdminActions";
import type { RequirementItem, AttachmentItem } from "@/lib/types";

export const dynamic = "force-dynamic";

async function resolveUrl(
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

export default async function ProjectDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const session = await getAdminSession();
  const isAdmin = Boolean(session);

  const project = await prisma.project.findUnique({
    where: { id: params.id },
    include: {
      requirements: {
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      },
      attachments: {
        where: { deletedAt: null },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!project || project.deletedAt) notFound();

  const thumbnailUrl = await resolveUrl(project.thumbnailKey, project.thumbnailUrl);

  const requirements: RequirementItem[] = project.requirements.map((r) => ({
    id: r.id,
    content: r.content,
    status: r.status,
    sortOrder: r.sortOrder,
  }));

  const attachments: AttachmentItem[] = await Promise.all(
    project.attachments.map(async (a) => ({
      id: a.id,
      name: a.name,
      type: a.type,
      filePath: a.filePath,
      externalUrl: a.externalUrl,
      fileSize: a.fileSize,
      downloadUrl: await resolveUrl(a.filePath, a.externalUrl),
    })),
  );

  return (
    <article className="max-w-3xl mx-auto">
      <Link
        href="/"
        className="text-sm text-gomguk-600 hover:underline mb-4 inline-block"
      >
        ← 목록으로
      </Link>

      {thumbnailUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={thumbnailUrl}
          alt={project.title}
          className="w-full aspect-[16/9] object-cover rounded-2xl mb-6"
        />
      )}

      <div className="mb-4">
        <StageBadge stage={project.stage} />
      </div>
      <h1 className="text-3xl font-bold mb-2">{project.title}</h1>
      <p className="text-gomguk-700 mb-6">{project.summary}</p>

      <StageProgress stage={project.stage} />

      {project.content && (
        <section className="mt-8 whitespace-pre-wrap text-gomguk-800 leading-relaxed">
          {project.content}
        </section>
      )}

      <section className="mt-10">
        <h2 className="text-xl font-bold mb-3">01. 요구사항 명세</h2>
        <RequirementManager
          projectId={project.id}
          initial={requirements}
          canEdit={isAdmin}
        />
      </section>

      <section className="mt-10">
        <h2 className="text-xl font-bold mb-3">02. 첨부파일</h2>
        <AttachmentManager
          projectId={project.id}
          initial={attachments}
          canEdit={isAdmin}
        />
      </section>

      {isAdmin && <AdminActions projectId={project.id} />}
    </article>
  );
}
