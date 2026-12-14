import { PrismaClient, Stage } from "@prisma/client";
import { hash } from "bcryptjs";

const prisma = new PrismaClient();

// 샘플 데이터(프로젝트 1건)를 넣으려면 SEED_SAMPLE_DATA=true 로 실행한다.
// 기본이 꺼져 있는 이유: 이 저장소는 PUBLIC이고 샘플이 회사 업무와 붙는 주제라
// 공개 배포 시 원치 않는 글이 함께 올라가는 것을 막기 위해서다.
const seedSample = /^(1|true|yes)$/i.test(process.env.SEED_SAMPLE_DATA ?? "");

async function main() {
  // 1) 관리자 계정 upsert (ADMIN_EMAIL / ADMIN_PASSWORD 환경변수 사용)
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) {
    console.warn(
      "[seed] ADMIN_EMAIL / ADMIN_PASSWORD 환경변수가 없습니다. 관리자 계정 생성을 건너뜁니다.",
    );
  } else if (password.length < 8) {
    throw new Error("[seed] ADMIN_PASSWORD는 8자 이상이어야 합니다.");
  } else {
    const passwordHash = await hash(password, 10);
    await prisma.user.upsert({
      where: { email },
      update: { passwordHash },
      create: { email, passwordHash, name: "관리자", role: "admin" },
    });
    console.log(`[seed] 관리자 계정 준비됨: ${email}`);
  }

  // 2) 샘플 프로젝트 (요청할 때만, 데이터가 없을 때만)
  if (!seedSample) {
    console.log("[seed] 샘플 데이터는 건너뜀 (SEED_SAMPLE_DATA=true 로 실행하면 생성)");
    return;
  }

  const count = await prisma.project.count();
  if (count === 0) {
    await prisma.project.create({
      data: {
        title: "샘플 프로젝트: 공중 디스플레이 아이디어",
        summary: "곰국노트 사용법을 익히기 위한 예시 기록",
        content:
          "이 글은 샘플입니다. 관리자 화면에서 수정하거나 삭제할 수 있습니다. 단계(상상→조사→요구사항→설계→실험→완료)를 옮겨 보며 흐름을 익혀 보세요.",
        stage: Stage.requirements,
        sortOrder: 1,
        requirements: {
          create: [
            { content: "아이디어를 한 줄로 설명한다", sortOrder: 1 },
            { content: "요구사항을 적고 확정 표시를 한다", sortOrder: 2 },
            { content: "참고 링크를 첨부한다", sortOrder: 3 },
          ],
        },
      },
    });
    console.log("[seed] 샘플 프로젝트 생성됨");
  } else {
    console.log(`[seed] 프로젝트 ${count}개 이미 존재 — 샘플 생성 건너뜀`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
