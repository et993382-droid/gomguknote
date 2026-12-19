import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { attachmentCreateSchema } from "@/lib/validators";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// 첨부 추가 (관리자만) — 파일은 업로드 후 key 전달, 링크는 externalUrl 전달
// externalUrl은 attachmentCreateSchema에서 http/https만 통과한다.
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "권한 없음" }, { status: 401 });

  const project = await db.projects.get(params.id);
  if (!project) return NextResponse.json({ error: "없음" }, { status: 404 });

  const body = await req.json().catch(() => null);
  const parsed = attachmentCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const d = parsed.data;

  if (d.type === "file" && !d.filePath) {
    return NextResponse.json({ error: "file 경로 필요" }, { status: 400 });
  }
  if (d.type === "link" && !d.externalUrl) {
    return NextResponse.json({ error: "URL 필요" }, { status: 400 });
  }

  const created = await db.attachments.create(params.id, {
    name: d.name,
    type: d.type,
    filePath: d.filePath ?? null,
    externalUrl: d.externalUrl ?? null,
    fileSize: d.fileSize ?? null,
  });

  return NextResponse.json(
    { id: created.id, createdAt: created.createdAt },
    { status: 201 },
  );
}
