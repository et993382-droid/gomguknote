import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

const attachmentCreateSchema = z.object({
  name: z.string().min(1).max(200),
  type: z.enum(["file", "link"]),
  filePath: z.string().optional().nullable(),
  externalUrl: z.string().url().optional().nullable(),
  fileSize: z.number().int().optional().nullable(),
});

// 첨부 추가 (관리자만) — 파일은 업로드 후 key 전달, 링크는 externalUrl 전달
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "권한 없음" }, { status: 401 });

  const project = await prisma.project.findUnique({ where: { id: params.id } });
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

  const created = await prisma.attachment.create({
    data: {
      projectId: params.id,
      name: d.name,
      type: d.type,
      filePath: d.type === "file" ? (d.filePath as string) : null,
      externalUrl: d.type === "link" ? (d.externalUrl as string) : null,
      fileSize: d.fileSize ?? null,
    },
  });

  return NextResponse.json(
    { id: created.id, createdAt: created.createdAt.toISOString() },
    { status: 201 },
  );
}
