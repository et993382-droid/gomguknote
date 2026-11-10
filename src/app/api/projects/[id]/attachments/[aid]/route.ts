import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { deleteObject } from "@/lib/s3";

export const runtime = "nodejs";

// 첨부 삭제 (관리자만) — 소프트 삭제 + S3 객체 삭제
export async function DELETE(_req: NextRequest, { params }: { params: { id: string; aid: string } }) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "권한 없음" }, { status: 401 });

  const att = await prisma.attachment.findUnique({ where: { id: params.aid } });
  if (!att || att.projectId !== params.id) {
    return NextResponse.json({ error: "없음" }, { status: 404 });
  }

  await prisma.attachment.update({
    where: { id: params.aid },
    data: { deletedAt: new Date() },
  });

  if (att.filePath) {
    await deleteObject(att.filePath).catch(() => {});
  }

  return NextResponse.json({ ok: true });
}
