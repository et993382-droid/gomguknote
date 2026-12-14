import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { isS3Configured, getSignedDownloadUrl } from "@/lib/s3";
import { ProjectForm } from "@/components/ProjectForm";

export const dynamic = "force-dynamic";

export default async function EditProjectPage({
  params,
}: {
  params: { id: string };
}) {
  const p = await prisma.project.findUnique({ where: { id: params.id } });
  if (!p) notFound();

  let thumbPreview: string | null = null;
  if (p.thumbnailKey && isS3Configured()) {
    try {
      thumbPreview = await getSignedDownloadUrl(p.thumbnailKey, 3600);
    } catch {
      thumbPreview = null;
    }
  } else {
    thumbPreview = p.thumbnailUrl;
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">프로젝트 수정</h1>
      <ProjectForm
        mode="edit"
        projectId={p.id}
        uploadsEnabled={isS3Configured()}
        initial={{
          title: p.title,
          summary: p.summary,
          content: p.content ?? "",
          stage: p.stage,
          sortOrder: p.sortOrder,
          thumbnailUrl: p.thumbnailUrl,
          thumbnailKey: p.thumbnailKey,
          thumbnailPreview: thumbPreview,
        }}
      />
    </div>
  );
}
