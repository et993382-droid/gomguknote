import { z } from "zod";

export const stageSchema = z.enum([
  "imagination",
  "research",
  "requirements",
  "design",
  "experiment",
  "complete",
]);

export const projectCreateSchema = z.object({
  title: z.string().min(1, "제목을 입력하세요").max(200),
  summary: z.string().min(1, "한 줄 설명을 입력하세요").max(300),
  content: z.string().max(100000).optional().nullable(),
  stage: stageSchema,
  thumbnailUrl: z.string().url().optional().nullable(),
  thumbnailKey: z.string().optional().nullable(),
  sortOrder: z.number().int().default(0),
});

export const projectUpdateSchema = projectCreateSchema.partial();

export const requirementCreateSchema = z.object({
  content: z.string().min(1, "내용을 입력하세요").max(5000),
  status: z.enum(["draft", "confirmed"]).optional(),
  sortOrder: z.number().int().optional(),
});

export const requirementUpdateSchema = requirementCreateSchema.partial();

export const attachmentLinkSchema = z.object({
  name: z.string().min(1, "이름을 입력하세요").max(200),
  externalUrl: z.string().url("올바른 URL을 입력하세요"),
});
