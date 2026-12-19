// DynamoDB에 저장되는 도메인 레코드 (직렬화 가능한 형태)
// 이전 Prisma 모델(User / Project / Requirement / Attachment)에 대응한다.
// 날짜는 모두 ISO 8601 문자열로 저장한다.

import type { StageKey } from "./stages";

export type UserRole = "admin";
export type RequirementStatus = "draft" | "confirmed";
export type AttachmentKind = "file" | "link";

export interface UserRecord {
  id: string;
  email: string;
  passwordHash: string;
  name: string | null;
  role: UserRole;
  createdAt: string;
}

export interface ProjectRecord {
  id: string;
  title: string;
  summary: string;
  content: string | null;
  stage: StageKey;
  sortOrder: number;
  thumbnailKey: string | null; // S3 객체 키
  thumbnailUrl: string | null; // 외부 이미지 URL
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null; // 소프트 삭제 시각
}

export interface RequirementRecord {
  id: string;
  projectId: string;
  content: string;
  status: RequirementStatus;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface AttachmentRecord {
  id: string;
  projectId: string;
  name: string;
  type: AttachmentKind;
  filePath: string | null; // S3 객체 키
  externalUrl: string | null;
  fileSize: number | null;
  createdAt: string;
  deletedAt: string | null;
}
