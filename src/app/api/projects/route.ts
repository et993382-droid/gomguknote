import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { projectCreateSchema } from "@/lib/validators";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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

  const project = await db.projects.create({
    title: d.title,
    summary: d.summary,
    content: d.content ?? null,
    stage: d.stage,
    thumbnailUrl: d.thumbnailUrl ?? null,
    thumbnailKey: d.thumbnailKey ?? null,
    sortOrder: d.sortOrder,
  });

  return NextResponse.json({ id: project.id }, { status: 201 });
}
