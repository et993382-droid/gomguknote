import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

// 휴지통에서 복원 (관리자만)
export async function POST(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "권한 없음" }, { status: 401 });

  const exists = await prisma.project.findUnique({ where: { id: params.id } });
  if (!exists) return NextResponse.json({ error: "없음" }, { status: 404 });

  await prisma.project.update({
    where: { id: params.id },
    data: { deletedAt: null },
  });
  return NextResponse.json({ ok: true });
}
