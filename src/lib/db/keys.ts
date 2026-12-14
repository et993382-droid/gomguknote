// 단일 테이블 키 설계
//
//   항목            pk                      sk                 gsi1pk            gsi1sk
//   프로젝트        PROJECT#<id>            META               PROJECT#LIST      <순서>#<역시간>#<id>
//   프로젝트(휴지통) PROJECT#<id>            META               PROJECT#TRASH     <역시간>#<id>
//   요구사항        PROJECT#<id>            REQ#<rid>          —                 —
//   첨부            PROJECT#<id>            ATT#<aid>          —                 —
//   관리자 계정      USER#<email>            META               —                 —
//
// 프로젝트 목록은 gsi1 하나로 처리한다(Scan 없음).
// 정렬은 기존 Prisma 쿼리와 같다: sortOrder 오름차순 → createdAt 내림차순.
// DynamoDB 정렬 키는 문자열 사전순이므로
//   sortOrder는 오프셋을 더한 고정폭 숫자, createdAt은 뒤집은(최신이 작아지는) 타임스탬프로 만든다.

export const GSI1_NAME = "gsi1";
export const LIST_GSI1PK = "PROJECT#LIST";
export const TRASH_GSI1PK = "PROJECT#TRASH";

const ORDER_OFFSET = 1_000_000; // 음수 sortOrder도 문자열 정렬이 맞도록
const ORDER_MAX = 8_999_999;
const ORDER_MIN = -999_999;
const ORDER_WIDTH = 7;
const TS_MAX = 9_999_999_999_999; // 2286년까지 커버
const TS_WIDTH = 13;

export const projectPk = (id: string) => `PROJECT#${id}`;
export const PROJECT_META_SK = "META";
export const requirementSk = (id: string) => `REQ#${id}`;
export const attachmentSk = (id: string) => `ATT#${id}`;
export const REQUIREMENT_SK_PREFIX = "REQ#";
export const ATTACHMENT_SK_PREFIX = "ATT#";
export const userPk = (email: string) => `USER#${email.trim().toLowerCase()}`;
export const USER_META_SK = "META";

function reverseTime(iso: string): string {
  const ms = Date.parse(iso);
  const safe = Number.isFinite(ms) ? ms : 0;
  return String(TS_MAX - safe).padStart(TS_WIDTH, "0");
}

// 프로젝트 목록/휴지통 정렬 키
// 끝에 id를 붙여 정렬 키가 절대 겹치지 않게 한다 (같은 시각·같은 순서로 만든 항목도 순서가 고정됨).
export function projectListSortKey(
  sortOrder: number,
  createdAt: string,
  id: string,
): string {
  const order = Math.trunc(Number(sortOrder) || 0);
  const clamped = Math.min(Math.max(order, ORDER_MIN), ORDER_MAX);
  return `${String(clamped + ORDER_OFFSET).padStart(ORDER_WIDTH, "0")}#${reverseTime(createdAt)}#${id}`;
}

export function trashSortKey(deletedAt: string, id: string): string {
  return `${reverseTime(deletedAt)}#${id}`;
}

// URL 경로에서 온 id를 키로 쓰기 전에 검사한다 (UUID/SKU 형태만 허용)
const ID_PATTERN = /^[0-9a-zA-Z_-]{1,64}$/;

export function isValidId(value: unknown): value is string {
  return typeof value === "string" && ID_PATTERN.test(value);
}
