// 클라이언트 컴포넌트로 넘겨주는 직렬화 가능한 데이터 타입
// (DB 레코드 타입을 클라이언트 번들에 포함시키지 않기 위해 별도 정의)

export type StageKey =
  | "imagination"
  | "research"
  | "requirements"
  | "design"
  | "experiment"
  | "complete";

export type AttachmentKind = "file" | "link";
export type RequirementStatus = "draft" | "confirmed";

export interface ProjectListItem {
  id: string;
  title: string;
  summary: string;
  thumbnailUrl: string | null; // 표시용 최종 URL (presigned 또는 외부 URL)
  stage: StageKey;
  sortOrder: number;
}

export interface RequirementItem {
  id: string;
  content: string;
  status: RequirementStatus;
  sortOrder: number;
}

export interface AttachmentItem {
  id: string;
  name: string;
  type: AttachmentKind;
  filePath: string | null;
  externalUrl: string | null;
  fileSize: number | null;
  downloadUrl: string | null; // file: presigned URL, link: externalUrl
}
