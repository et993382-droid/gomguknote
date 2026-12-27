import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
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

  const project = await db.projects.get(params.id);
  if (!project || project.deletedAt) notFound();

  // 공개 화면에는 확정(confirmed)된 요구사항만 노출한다.
  // 미확정 초안(draft)은 관리자에게만 보인다.
  const projectRequirements = await db.requirements.list(
    project.id,
    isAdmin ? undefined : { status: "confirmed" },
  );

  // 삭제(비공개)된 첨부는 목록에서 제외된다
  const projectAttachments = await db.attachments.list(project.id);

  const thumbnailUrl = safeHttpUrl(
    await resolveUrl(project.thumbnailKey, project.thumbnailUrl),
  );

  const requirements: RequirementItem[] = projectRequirements.map((r) => ({
    id: r.id,
    content: r.content,
    status: r.status,
    sortOrder: r.sortOrder,
  }));

  const draftCount = isAdmin
    ? requirements.filter((r) => r.status === "draft").length
    : 0;

  const attachments: AttachmentItem[] = await Promise.all(
    projectAttachments.map(async (a) => ({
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
    <article className="mx-auto max-w-3xl">
      <Link
        href="/#notes"
        className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white/75 px-3.5 py-1.5 text-[13px] font-medium text-ink-600 transition hover:border-ink-300 hover:bg-white hover:text-ink-900"
      >
        ← 기록 노트
      </Link>

      {thumbnailUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={thumbnailUrl}
          alt={project.title}
          className="mt-5 aspect-[16/9] w-full rounded-[22px] border border-line object-cover shadow-card"
        />
      )}

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <StageBadge stage={project.stage} />
        <span className="font-mono text-[11px] font-semibold tracking-[0.18em] text-ink-400">
          R&amp;D NOTE
        </span>
      </div>
      <h1 className="mt-2 break-keep text-3xl font-extrabold tracking-tight text-ink-900 sm:text-4xl">
        {project.title}
      </h1>
      <p className="mt-3 break-keep text-[15px] leading-relaxed text-ink-500">{project.summary}</p>

      <div className="mt-5 rounded-2xl border border-line bg-white/70 p-3.5">
        <StageProgress stage={project.stage} />
      </div>

      {project.content && (
        <section className="mt-7 whitespace-pre-wrap break-keep rounded-[22px] border border-line bg-white/80 p-5 text-[15px] leading-relaxed text-ink-700 shadow-card sm:p-6">
          {project.content}
        </section>
      )}

      <section className="mt-10">
        <div className="flex flex-wrap items-baseline gap-2">
          <h2 className="text-xl font-extrabold tracking-tight text-ink-900">
            <span className="mr-2 font-mono text-sm font-semibold text-coral-500">01</span>
            요구사항 명세
          </h2>
          {isAdmin && draftCount > 0 && (
            <p className="text-xs text-ink-400">
              초안 {draftCount}개는 관리자에게만 보입니다. (공개 화면에는 확정된 항목만 표시)
            </p>
          )}
        </div>
        <div className="mt-3">
          <RequirementManager
            projectId={project.id}
            initial={requirements}
            canEdit={isAdmin}
          />
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-xl font-extrabold tracking-tight text-ink-900">
          <span className="mr-2 font-mono text-sm font-semibold text-coral-500">02</span>
          첨부파일
        </h2>
        <div className="mt-3">
          <AttachmentManager
            projectId={project.id}
            initial={attachments}
            canEdit={isAdmin}
            uploadsEnabled={isS3Configured()}
          />
        </div>
      </section>

      {isAdmin && <AdminActions projectId={project.id} />}
    </article>
  );
}
