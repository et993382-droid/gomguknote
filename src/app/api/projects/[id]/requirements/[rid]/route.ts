import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { requirementUpdateSchema } from "@/lib/validators";

export const runtime = "nodejs";

// 요구사항 수정 (관리자만)
export async function PATCH(req: NextRequest, { params }: { params: { id: string; rid: string } }) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "권한 없음" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = requirementUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const d = parsed.data;

  const exists = await prisma.requirement.findUnique({ where: { id: params.rid } });
  if (!exists || exists.projectId !== params.id) {
    return NextResponse.json({ error: "없음" }, { status: 404 });
  }

  await prisma.requirement.update({
    where: { id: params.rid },
    data: {
      ...(d.content !== undefined && { content: d.content }),
      ...(d.status !== undefined && { status: d.status }),
      ...(d.sortOrder !== undefined && { sortOrder: d.sortOrder }),
    },
  });
  return NextResponse.json({ ok: true });
}

// 요구사항 삭제 (관리자만)
export async function DELETE(_req: NextRequest, { params }: { params: { id: string; rid: string } }) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "권한 없음" }, { status: 401 });

  const exists = await prisma.requirement.findUnique({ where: { id: params.rid } });
  if (!exists || exists.projectId !== params.id) {
    return NextResponse.json({ error: "없음" }, { status: 404 });
  }

  await prisma.requirement.delete({ where: { id: params.rid } });
  return NextResponse.json({ ok: true });
}
