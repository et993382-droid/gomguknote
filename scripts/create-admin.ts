import { hash } from "bcryptjs";
import { createDb } from "../src/lib/db/index";
import { getDocClient, tableName } from "../src/lib/db/client";

// 관리자 계정 초기 생성/비밀번호 변경.
//
//   ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='8자 이상' npm run admin:create
//
// 배포한 스택의 테이블에 쓰려면 TABLE_NAME 을 지정한다(기본 gomguknote-dev).
// 로컬 DynamoDB를 쓰려면 DYNAMODB_ENDPOINT=http://localhost:8000 을 함께 지정한다.
// 자격 증명은 aws configure / 환경변수 / SSO 등 로컬 AWS 설정을 그대로 쓴다.

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !email.includes("@")) {
    console.error("[admin] ADMIN_EMAIL 을 올바른 이메일로 지정하세요.");
    process.exit(1);
  }
  if (!password || password.length < 8) {
    console.error("[admin] ADMIN_PASSWORD 는 8자 이상이어야 합니다.");
    process.exit(1);
  }

  const db = createDb({
    client: getDocClient(),
    table: tableName(),
    now: () => new Date(),
  });

  const passwordHash = await hash(password, 10);
  const user = await db.users.upsertAdmin({ email, passwordHash, name: "관리자" });
  console.log(`[admin] 준비됨: ${user.email} (테이블 ${tableName()})`);

  // 샘플 데이터는 요청할 때만, 프로젝트가 하나도 없을 때만 넣는다.
  // (이 저장소는 PUBLIC이라 회사 업무와 겹칠 수 있는 예시를 기본으로 만들지 않는다)
  const seedSample = /^(1|true|yes)$/i.test(process.env.SEED_SAMPLE_DATA ?? "");
  if (!seedSample) return;

  const existing = await db.projects.listAll();
  if (existing.length > 0) {
    console.log(`[admin] 프로젝트 ${existing.length}개가 이미 있어 샘플은 건너뜁니다.`);
    return;
  }

  const project = await db.projects.create({
    title: "샘플 프로젝트: 공중 디스플레이 아이디어",
    summary: "곰국노트 사용법을 익히기 위한 예시 기록",
    content:
      "이 글은 샘플입니다. 관리자 화면에서 수정하거나 삭제할 수 있습니다. 단계(상상→조사→요구사항→설계→실험→완료)를 옮겨 보며 흐름을 익혀 보세요.",
    stage: "requirements",
    sortOrder: 1,
  });
  const samples = [
    "아이디어를 한 줄로 설명한다",
    "요구사항을 적고 확정 표시를 한다",
    "참고 링크를 첨부한다",
  ];
  for (const [index, content] of samples.entries()) {
    await db.requirements.create(project.id, { content, sortOrder: index + 1 });
  }
  console.log("[admin] 샘플 프로젝트를 만들었습니다.");
}

main().catch((error) => {
  console.error("[admin] 실패:", error);
  process.exit(1);
});
