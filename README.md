# 🍲 곰국노트 (Gomguk Note)

끓일수록 깊어지는 **아이디어 기록장** — 사이드 프로젝트 아이디어를 6단계(상상 → 조사 → 요구사항 정의 → 설계 → 실험 → 완료)로 굴려 가며 기록하는 개인 R&D 노트입니다.

- 공개 화면: 프로젝트 목록(9개씩 페이지네이션) + 상세(진행 단계·요구사항 명세·첨부)
- 관리자 화면: 로그인, 작성/수정, 휴지통(소프트 삭제 → 복원/완전 삭제)
- 스택: Next.js 14 (App Router) · React 18 · TypeScript · Tailwind · Prisma 5 + PostgreSQL · NextAuth(Credentials, JWT) · AWS S3(선택)

---

## 1. 3분 안에 웹에 올리기 (Vercel + Neon, 0원)

무료 조합: **Vercel Hobby(웹 호스팅) + Neon Free(PostgreSQL)**. Supabase Free로 해도 됩니다(4-B 참고).

### 1-A. Neon에서 무료 DB 만들기 (약 1분)

1. <https://neon.tech> → GitHub 계정으로 로그인 → **New Project**
   - 지역은 `Asia Pacific (Singapore)` 정도면 한국에서 충분히 빠릅니다.
2. 프로젝트 화면의 **Connection string**을 복사합니다.
   - `postgresql://<user>:<password>@ep-xxxx.ap-southeast-1.aws.neon.tech/neondb?sslmode=require`
   - **`-pooler`가 붙지 않은 "직접(direct)" 주소**를 쓰면 마이그레이션까지 한 번에 됩니다. (트래픽이 늘어 풀러가 필요해지면 4-A 참고)

### 1-B. Vercel에 배포 (약 2분)

1. <https://vercel.com> → **Continue with GitHub** → **Add New… → Project**
2. `gomguknote` 저장소 → **Import** (Framework는 Next.js로 자동 인식)
3. **Environment Variables**에 아래 4개를 넣고 **Deploy**:

   | 이름 | 값 |
   |---|---|
   | `DATABASE_URL` | 1-A에서 복사한 Neon 주소 |
   | `NEXTAUTH_SECRET` | 터미널에서 `openssl rand -base64 32` 결과 (아무 긴 무작위 문자열) |
   | `NEXTAUTH_URL` | `https://<프로젝트명>.vercel.app` (배포 후 정해지는 주소) |
   | `ADMIN_EMAIL` / `ADMIN_PASSWORD` | 관리자 로그인에 쓸 이메일 / 8자 이상 비밀번호 |

4. 배포가 끝나면 `https://<프로젝트명>.vercel.app/admin/login` 에서 로그인합니다.

> 배포 스크립트(`vercel-build`)가 **스키마 적용(`prisma migrate deploy`) → 관리자 계정 시드 → 빌드**를 자동으로 실행합니다.
> 즉, 표를 채우고 Deploy만 누르면 빈 DB에 테이블과 관리자 계정까지 만들어집니다.
> `NEXTAUTH_URL`을 모른 채 먼저 배포했다면, 주소가 나온 뒤 값을 채우고 **Redeploy** 한 번만 하면 됩니다.

### 1-C. 배포 후 확인할 것

- [ ] `/` 목록이 뜬다 (프로젝트 0개면 "아직 기록된 아이디어가 없어요")
- [ ] `/admin/login` 로그인 → `/admin` 진입된다
- [ ] 새 프로젝트를 하나 만들고 상세 화면이 열린다
- [ ] 로그아웃 상태에서 `/admin`에 들어가면 로그인 화면으로 튕긴다

---

## 2. 로컬에서 실행

```bash
npm install                 # postinstall이 prisma generate까지 실행
cp .env.example .env        # DATABASE_URL, NEXTAUTH_SECRET 채우기
npx prisma migrate deploy   # 또는 npx prisma db push
npm run db:seed             # ADMIN_EMAIL/ADMIN_PASSWORD로 관리자 계정 생성
npm run dev                 # http://localhost:3000
```

- Node.js 20 이상 (`.nvmrc` 참고)
- 로컬 DB가 없다면 Docker 한 줄로:
  ```bash
  docker run --name gomguknote-pg -e POSTGRES_PASSWORD=postgres -p 5432:5432 -d postgres:16
  # DATABASE_URL="postgresql://postgres:postgres@localhost:5432/postgres?schema=public"
  ```

### 자주 쓰는 명령

| 명령 | 설명 |
|---|---|
| `npm run dev` / `build` / `start` | 개발 / 프로덕션 빌드 / 실행 |
| `npm run lint` | ESLint (`next lint`) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run db:deploy` | 마이그레이션 적용 (`prisma migrate deploy`) |
| `npm run db:migrate` | 스키마 변경 후 새 마이그레이션 생성 (`prisma migrate dev`) |
| `npm run db:push` | 마이그레이션 없이 스키마만 밀어 넣기 (빠른 실험용) |
| `npm run db:seed` | 관리자 계정 upsert (+ `SEED_SAMPLE_DATA=true`면 샘플 프로젝트) |
| `npm run db:studio` | Prisma Studio로 데이터 보기 |

---

## 3. 환경변수

| 변수 | 필수 | 설명 |
|---|---|---|
| `DATABASE_URL` | ✅ | PostgreSQL 접속 주소 (`?sslmode=require` 포함) |
| `NEXTAUTH_SECRET` | ✅ | 세션 JWT 서명 키. 없으면 로그인 세션이 유지되지 않음 |
| `NEXTAUTH_URL` | ✅(배포) | 사이트 공개 주소. 로컬은 `http://localhost:3000` |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | 권장 | 시드에서 관리자 계정 생성/갱신. 비밀번호는 8자 이상 |
| `AWS_REGION`, `AWS_S3_BUCKET`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | 선택 | 없으면 **파일 업로드만 꺼지고** 나머지는 정상 (링크 첨부는 가능) |
| `SEED_SAMPLE_DATA` | 선택 | `true`면 프로젝트가 없을 때 예시 프로젝트 1건 생성 (기본 꺼짐) |

> **S3 없이도 배포됩니다.** 업로드 API는 503을 돌려주고, 화면에는 "파일 업로드가 꺼져 있습니다" 안내가 뜹니다.
> 파일 첨부가 필요해지면 S3 버킷 하나 만들고 위 4개 값을 넣은 뒤 재배포하면 됩니다.

---

## 4. DB 이야기 (마이그레이션 · 무료 DB 대안)

### 4-A. Neon 풀러 주의
서버리스에서는 동시 연결이 쉽게 늘어납니다. 연결 한도에 부딪히면 Neon의 **pooled**(`-pooler`, 6543) 주소를
`DATABASE_URL`에 넣고 끝에 `?pgbouncer=true&connection_limit=1`을 붙이세요.
이때 `prisma migrate deploy`는 **직접 주소**로 실행해야 합니다(로컬 `.env`의 `DATABASE_URL`을 잠깐 직접 주소로 바꿔 한 번 실행).

### 4-B. Supabase를 쓸 경우
- 직접 연결(5432): `postgresql://postgres:<PW>@db.<ref>.supabase.co:5432/postgres` → 마이그레이션/일반 사용 모두 OK
- 풀러(6543): `...pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1` → 런타임용

### 4-C. 스키마
`prisma/migrations/20261215000000_init/migration.sql` 에 초기 마이그레이션이 들어 있습니다(테이블·enum·인덱스·FK).
이후 모델을 바꾸면 `npx prisma migrate dev --name <이름>` 으로 마이그레이션을 추가하고 커밋하세요.

---

## 5. 보안 — 공개 배포 전에 적용한 것

| 항목 | 내용 | 위치 |
|---|---|---|
| 로그인 브루트포스 방어 | 같은 **IP+이메일**로 10분에 5회 실패하면 10분 차단(메모리 기반). 차단 시 "N분 후 다시 시도" 안내 | `src/lib/auth.ts`, `src/lib/rate-limit.ts` |
| 계정 존재 여부 숨김 | 없는 계정도 더미 bcrypt 해시와 비교 → 응답 시간으로 계정 유무를 알 수 없게 | `src/lib/auth.ts` |
| 내부 오류 비노출 | DB 장애 등은 `LOGIN_UNAVAILABLE`로만 응답하고 상세는 서버 로그에만 기록 | `src/lib/auth.ts`, `src/components/LoginForm.tsx` |
| 업로드 제한 | **최대 5MB**, 확장자 허용목록(pdf·png·jpg·webp·gif·txt·md·csv·pptx·docx·xlsx·hwp·hwpx·zip), 확장자-MIME 일치 검사, 본문 크기 선검사(413) | `src/lib/upload.ts`, `src/app/api/upload/route.ts` |
| 외부 링크 스킴 제한 | `http://`·`https://`만 허용(`javascript:`·`data:` 차단). 저장 시점(zod)과 렌더 시점 모두 검사 | `src/lib/url.ts`, `src/lib/validators.ts` |
| 외부 링크 렌더 | `target="_blank"` + `rel="noopener noreferrer"` | `src/components/AttachmentManager.tsx` |
| 초안 비공개 | **미확정(draft) 요구사항은 공개 상세 화면에 나오지 않음** (관리자만 "초안" 배지와 함께 표시) | `src/app/(public)/projects/[id]/page.tsx` |
| 삭제 첨부 비공개 | `deletedAt`이 있는 첨부는 공개/관리 화면 모두에서 제외 | 같은 파일, `src/app/api/projects/[id]/attachments/...` |
| 관리자 경로 이중 방어 | middleware(`/admin/:path*` 전체) + 관리자 레이아웃에서 세션 없으면 리다이렉트. `/admin`(정확한 경로)도 포함 | `src/middleware.ts`, `src/app/admin/layout.tsx` |
| 로그인 후 이동 경로 | `callbackUrl`은 사이트 내부 경로만 허용(오픈 리다이렉트 차단) | `src/app/(auth)/admin/login/page.tsx` |
| 응답 헤더 | `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `X-Powered-By` 제거 | `next.config.mjs` |
| 빌드 검사 | 빌드 시 ESLint 검사 + 타입체크 통과 (`ignoreDuringBuilds: false`) | `next.config.mjs`, `package.json` |

### 남은 것 / 알아 둘 점

- **Next.js 14.2.35의 알려진 보안 공지**: `npm audit`에 Next 관련 다수(주로 DoS·이미지 최적화 계열)가 남아 있고,
  근본 해결은 Next 16으로의 메이저 업그레이드입니다. 이 앱은 `next/image`·Server Actions·rewrites를 쓰지 않아
  해당 기능을 통한 공격면은 없지만, 공개 트래픽이 늘면 업그레이드를 계획하세요.
- **rate limit은 메모리 기반**이라 서버리스 인스턴스마다 따로 셉니다. 강한 방어가 필요하면 Upstash Redis 등 외부 저장소로 교체.
- **첨부의 공개 범위**: 지금은 살아 있는 첨부가 모두 공개 화면에 보입니다. 내부 문서를 섞어 쓰려면 첨부에
  `isPublic` 같은 컬럼을 추가해 필터하는 작업이 필요합니다(스키마 변경).
- 이 저장소는 **PUBLIC**입니다. `prisma/seed.ts`의 샘플은 회사 업무와 겹칠 수 있는 예시라 **기본 생성이 꺼져** 있습니다
  (`SEED_SAMPLE_DATA=true`로만 생성). 민감한 아이디어를 기록할 거라면 저장소를 private으로 돌리는 것을 검토하세요.
- 첨부 삭제 시 S3 객체도 바로 지웁니다(휴지통에서 프로젝트를 복원해도 파일은 돌아오지 않음). 의도된 동작입니다.

---

## 6. 문제 해결

| 증상 | 원인/해결 |
|---|---|
| 배포 후 500, 로그에 `P1001` / `Can't reach database` | `DATABASE_URL` 오타·`sslmode=require` 누락, 또는 Neon 프로젝트가 일시정지 상태 |
| 로그인은 되는데 새로고침하면 풀림 | `NEXTAUTH_SECRET` 미설정 또는 값이 바뀜 |
| 로그인 후 계속 로그인 화면으로 돌아옴 | `NEXTAUTH_URL`이 실제 접속 주소와 다름 (`https://...`) |
| `/admin/login`에서 "지금은 로그인할 수 없습니다" | DB 연결 실패. Vercel 로그의 `[auth] 사용자 조회 중 실패` 확인 |
| 빌드 실패 `prisma migrate deploy` 단계 | DB 주소가 풀러(6543)일 수 있음 → 직접 주소로 바꿔 재배포 (4-A) |
| 런타임 `Prisma Client could not locate the Query Engine for runtime "rhel-openssl-3.0.x"` | `prisma/schema.prisma`의 `binaryTargets`에 배포 런타임이 들어 있는지 확인 (`native`, `rhel-openssl-3.0.x` 기본 포함) |
| 파일 업로드 버튼이 안 보임 | S3 환경변수 미설정 (의도된 동작) |

---

## 7. 다음에 하면 좋은 것

- 6단계 중 설계·실험 섹션(03·04) 화면 추가 — 지금은 요구사항(01)·첨부(02)만 렌더
- 본문 마크다운/리치텍스트, 단계 필터·검색·태그
- Next.js 16 / React 19 업그레이드 (보안 공지 정리)
- 커스텀 도메인 연결 + `NEXTAUTH_URL` 갱신
