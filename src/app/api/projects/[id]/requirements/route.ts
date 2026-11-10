import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { requirementCreateSchema } from "@/lib/validators";

export const runtime = "nodejs";

// 요구사항 추가 (관리자만)
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "권한 없음" }, { status: 401 });

  const project = await prisma.project.findUnique({ where: { id: params.id } });
  if (!project) return NextResponse.json({ error: "없음" }, { status: 404 });

  const body = await req.json().catch(() => null);
  const parsed = requirementCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const d = parsed.data;

  const created = await prisma.requirement.create({
    data: {
      projectId: params.id,
      content: d.content,
      status: d.status ?? "draft",
      sortOrder: d.sortOrder ?? 0,
    },
  });

  return NextResponse.json(
    { id: created.id, createdAt: created.createdAt.toISOString() },
    { status: 201 },
  );
}
