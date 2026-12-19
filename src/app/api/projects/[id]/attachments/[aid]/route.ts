import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { deleteObject } from "@/lib/s3";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// 첨부 삭제 (관리자만) — 소프트 삭제 + S3 객체 삭제
export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string; aid: string } },
) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "권한 없음" }, { status: 401 });

  const att = await db.attachments.get(params.id, params.aid);
  if (!att) return NextResponse.json({ error: "없음" }, { status: 404 });

  await db.attachments.softDelete(params.id, params.aid);

  if (att.filePath) {
    await deleteObject(att.filePath).catch(() => {});
  }

  return NextResponse.json({ ok: true });
}
