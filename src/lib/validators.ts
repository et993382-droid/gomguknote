import { z } from "zod";
import { isHttpUrl } from "./url";

export const stageSchema = z.enum([
  "imagination",
  "research",
  "requirements",
  "design",
  "experiment",
  "complete",
]);

// 외부 링크/이미지 URL — http:// 또는 https:// 만 허용한다.
// (z.string().url()은 URL 생성자 기반이라 javascript: 같은 스킴을 통과시킬 수 있음)
export const httpUrlSchema = z
  .string()
  .trim()
  .max(2048, "주소가 너무 깁니다")
  .refine(isHttpUrl, {
    message: "http:// 또는 https:// 로 시작하는 주소만 사용할 수 있습니다.",
  });

export const projectCreateSchema = z.object({
  title: z.string().min(1, "제목을 입력하세요").max(200),
  summary: z.string().min(1, "한 줄 설명을 입력하세요").max(300),
  content: z.string().max(100000).optional().nullable(),
  stage: stageSchema,
  thumbnailUrl: httpUrlSchema.optional().nullable(),
  thumbnailKey: z.string().max(1024).optional().nullable(),
  sortOrder: z.number().int().default(0),
});

export const projectUpdateSchema = projectCreateSchema.partial();

export const requirementCreateSchema = z.object({
  content: z.string().min(1, "내용을 입력하세요").max(5000),
  status: z.enum(["draft", "confirmed"]).optional(),
  sortOrder: z.number().int().optional(),
});

export const requirementUpdateSchema = requirementCreateSchema.partial();

export const attachmentCreateSchema = z.object({
  name: z.string().min(1, "이름을 입력하세요").max(200),
  type: z.enum(["file", "link"]),
  filePath: z.string().min(1).max(1024).optional().nullable(),
  externalUrl: httpUrlSchema.optional().nullable(),
  fileSize: z.number().int().nonnegative().optional().nullable(),
});
