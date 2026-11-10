import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { projectUpdateSchema } from "@/lib/validators";
import { deleteObject } from "@/lib/s3";

export const runtime = "nodejs";

// 프로젝트 수정 (관리자만)
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "권한 없음" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = projectUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const d = parsed.data;

  const exists = await prisma.project.findUnique({ where: { id: params.id } });
  if (!exists) return NextResponse.json({ error: "없음" }, { status: 404 });

  // 썸네일이 교체/삭제된 경우 이전 S3 객체 정리
  if (d.thumbnailKey !== undefined && exists.thumbnailKey && exists.thumbnailKey !== d.thumbnailKey) {
    await deleteObject(exists.thumbnailKey).catch(() => {});
  }

  await prisma.project.update({
    where: { id: params.id },
    data: {
      ...(d.title !== undefined && { title: d.title }),
      ...(d.summary !== undefined && { summary: d.summary }),
      ...(d.content !== undefined && { content: d.content }),
      ...(d.stage !== undefined && { stage: d.stage }),
      ...(d.thumbnailUrl !== undefined && { thumbnailUrl: d.thumbnailUrl }),
      ...(d.thumbnailKey !== undefined && { thumbnailKey: d.thumbnailKey }),
      ...(d.sortOrder !== undefined && { sortOrder: d.sortOrder }),
    },
  });

  return NextResponse.json({ ok: true });
}

// 삭제: 기본=소프트 삭제, ?purge=1 이면 완전 삭제
export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "권한 없음" }, { status: 401 });

  const purge = req.nextUrl.searchParams.get("purge") === "1";
  const project = await prisma.project.findUnique({ where: { id: params.id } });
  if (!project) return NextResponse.json({ error: "없음" }, { status: 404 });

  if (purge) {
    const attachments = await prisma.attachment.findMany({ where: { projectId: params.id } });
    const keys = [project.thumbnailKey, ...attachments.map((a) => a.filePath)].filter(
      (k): k is string => Boolean(k),
    );
    await Promise.all(keys.map((k) => deleteObject(k).catch(() => {})));
    await prisma.project.delete({ where: { id: params.id } });
    return NextResponse.json({ ok: true, purged: true });
  }

  await prisma.project.update({
    where: { id: params.id },
    data: { deletedAt: new Date() },
  });
  return NextResponse.json({ ok: true });
}
