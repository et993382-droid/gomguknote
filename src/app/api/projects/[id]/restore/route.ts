import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// 휴지통에서 복원 (관리자만)
export async function POST(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "권한 없음" }, { status: 401 });

  const restored = await db.projects.restore(params.id);
  if (!restored) return NextResponse.json({ error: "없음" }, { status: 404 });

  return NextResponse.json({ ok: true });
}
