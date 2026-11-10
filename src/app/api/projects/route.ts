import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { projectCreateSchema } from "@/lib/validators";

export const runtime = "nodejs";

// 프로젝트 생성 (관리자만)
export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "권한 없음" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = projectCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const d = parsed.data;

  const project = await prisma.project.create({
    data: {
      title: d.title,
      summary: d.summary,
      content: d.content ?? undefined,
      stage: d.stage,
      thumbnailUrl: d.thumbnailUrl ?? undefined,
      thumbnailKey: d.thumbnailKey ?? undefined,
      sortOrder: d.sortOrder,
    },
  });

  return NextResponse.json({ id: project.id }, { status: 201 });
}
