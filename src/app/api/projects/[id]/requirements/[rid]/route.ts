import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { requirementUpdateSchema } from "@/lib/validators";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// 요구사항 수정 (관리자만)
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string; rid: string } },
) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "권한 없음" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = requirementUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const d = parsed.data;

  // 프로젝트 파티션 안에서만 찾으므로 다른 프로젝트의 요구사항은 건드릴 수 없다
  const updated = await db.requirements.update(params.id, params.rid, {
    ...(d.content !== undefined && { content: d.content }),
    ...(d.status !== undefined && { status: d.status }),
    ...(d.sortOrder !== undefined && { sortOrder: d.sortOrder }),
  });
  if (!updated) return NextResponse.json({ error: "없음" }, { status: 404 });

  return NextResponse.json({ ok: true });
}

// 요구사항 삭제 (관리자만)
export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string; rid: string } },
) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "권한 없음" }, { status: 401 });

  const deleted = await db.requirements.remove(params.id, params.rid);
  if (!deleted) return NextResponse.json({ error: "없음" }, { status: 404 });

  return NextResponse.json({ ok: true });
}
