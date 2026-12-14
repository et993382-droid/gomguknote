import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { requirementCreateSchema } from "@/lib/validators";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// 요구사항 추가 (관리자만)
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "권한 없음" }, { status: 401 });

  const project = await db.projects.get(params.id);
  if (!project) return NextResponse.json({ error: "없음" }, { status: 404 });

  const body = await req.json().catch(() => null);
  const parsed = requirementCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const d = parsed.data;

  const created = await db.requirements.create(params.id, {
    content: d.content,
    status: d.status ?? "draft",
    sortOrder: d.sortOrder ?? 0,
  });

  return NextResponse.json(
    { id: created.id, createdAt: created.createdAt },
    { status: 201 },
  );
}
