import { PrismaClient, Stage } from "@prisma/client";
import { hash } from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  // 1) 관리자 계정 upsert (ADMIN_EMAIL / ADMIN_PASSWORD 환경변수 사용)
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) {
    console.warn(
      "[seed] ADMIN_EMAIL / ADMIN_PASSWORD 환경변수가 없습니다. 관리자 계정 생성을 건너뜁니다.",
    );
  } else {
    const passwordHash = await hash(password, 10);
    await prisma.user.upsert({
      where: { email },
      update: { passwordHash },
      create: { email, passwordHash, name: "관리자", role: "admin" },
    });
    console.log(`[seed] 관리자 계정 준비됨: ${email}`);
  }

  // 2) 샘플 프로젝트 (데이터가 없을 때만)
  const count = await prisma.project.count();
  if (count === 0) {
    await prisma.project.create({
      data: {
        title: "Holo Wallpad",
        summary: "공간 자체를 인터페이스로 만드는 차세대 월패드",
        content:
          "별도 디스플레이 없이 공중에 방문자 영상을 표시하고, 천장에 매립된 광학 장치로 사용자 위치를 추적·제스처 인식하는 프로젝트.",
        stage: Stage.requirements,
        sortOrder: 1,
        requirements: {
          create: [
            { content: "별도 디스플레이 없이 공중에 방문자 영상 표시", sortOrder: 1 },
            { content: "천장에 광학 장치 매립", sortOrder: 2 },
            { content: "사용자 위치 추적 및 제스처 인식", sortOrder: 3 },
          ],
        },
      },
    });
    console.log("[seed] 샘플 프로젝트(Holo Wallpad) 생성됨");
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
