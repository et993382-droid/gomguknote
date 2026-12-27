import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

// Lambda에서는 실행 역할(IAM) 자격 증명을 SDK 기본 체인이 그대로 집어 쓴다.
// 로컬(.env)에서는 AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY 를 넣으면 된다.
const region = process.env.AWS_REGION ?? "ap-northeast-2";
const bucket = process.env.S3_BUCKET ?? process.env.AWS_S3_BUCKET ?? "";

// credentials 를 직접 넘기지 않는다. Lambda 의 임시 키는 AWS_SESSION_TOKEN 이 함께 있어야 하는데,
// 키 두 개만 넘기면 S3 가 InvalidAccessKeyId 로 거부한다. 기본 체인은 토큰까지 읽는다.
export const s3 = new S3Client({ region });

export function bucketName() {
  return bucket;
}

// 버킷 이름만 있으면 업로드 가능 (자격 증명은 실행 역할에서 온다)
export function isS3Configured() {
  return Boolean(bucket);
}

// 업로드 키: uploads/<uuid>/<filename>
export function buildObjectKey(parts: string[]) {
  return parts.filter(Boolean).join("/");
}

export async function putObject(
  key: string,
  body: Buffer,
  contentType: string,
) {
  await s3.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: body,
      ContentType: contentType,
    }),
  );
}

export async function deleteObject(key: string) {
  if (!key || !bucket) return;
  await s3.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
}

// 다운로드/표시용 프리사인드 URL (로컬 서명 — 네트워크 호출 없음, 빠름)
export async function getSignedDownloadUrl(key: string, expiresIn = 3600) {
  return getSignedUrl(
    s3,
    new GetObjectCommand({ Bucket: bucket, Key: key }),
    { expiresIn },
  );
}
