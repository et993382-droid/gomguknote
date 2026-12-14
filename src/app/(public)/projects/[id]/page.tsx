import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { isS3Configured, getSignedDownloadUrl } from "@/lib/s3";
import { safeHttpUrl } from "@/lib/url";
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
        // 공개 화면에는 확정(confirmed)된 요구사항만 노출한다.
        // 미확정 초안(draft)은 관리자에게만 보인다.
        where: isAdmin ? undefined : { status: "confirmed" },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      },
      attachments: {
        // 삭제(비공개)된 첨부 제외
        where: { deletedAt: null },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!project || project.deletedAt) notFound();

  const thumbnailUrl = safeHttpUrl(
    await resolveUrl(project.thumbnailKey, project.thumbnailUrl),
  );

  const requirements: RequirementItem[] = project.requirements.map((r) => ({
    id: r.id,
    content: r.content,
    status: r.status,
    sortOrder: r.sortOrder,
  }));

  const draftCount = isAdmin
    ? requirements.filter((r) => r.status === "draft").length
    : 0;

  const attachments: AttachmentItem[] = await Promise.all(
    project.attachments.map(async (a) => ({
      id: a.id,
      name: a.name,
      type: a.type,
      filePath: a.filePath,
      // 저장된 값이 http(s)가 아니면(예전 데이터의 javascript: 등) 링크로 만들지 않는다
      externalUrl: safeHttpUrl(a.externalUrl),
      fileSize: a.fileSize,
      downloadUrl: safeHttpUrl(await resolveUrl(a.filePath, a.externalUrl)),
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
        <h2 className="text-xl font-bold mb-1">01. 요구사항 명세</h2>
        {isAdmin && draftCount > 0 && (
          <p className="text-xs text-gomguk-500 mb-2">
            초안 {draftCount}개는 관리자에게만 보입니다. (공개 화면에는 확정된 항목만 표시)
          </p>
        )}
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
          uploadsEnabled={isS3Configured()}
        />
      </section>

      {isAdmin && <AdminActions projectId={project.id} />}
    </article>
  );
}
