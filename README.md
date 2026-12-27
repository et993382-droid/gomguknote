# 🍲 곰국노트 (Gomguk Note)

끓일수록 깊어지는 **아이디어 기록장** — 사이드 프로젝트 아이디어를 6단계(상상 → 조사 → 요구사항 정의 → 설계 → 실험 → 완료)로 굴려 가며 기록하는 개인 R&D 노트입니다.

- 공개 화면: 프로젝트 목록(9개씩 페이지네이션) + 상세(진행 단계·요구사항 명세·첨부)
- 메인 히어로: **은선's research** AIoT 인터랙티브 마인드맵(4축 · 8가지 · 21노드 + 보조 키워드)
- 관리자 화면: 로그인, 작성/수정, 휴지통(소프트 삭제 → 복원/완전 삭제)
- 스택: **Next.js 14 (App Router) · React 18 · TypeScript · Tailwind · AWS Lambda + HTTP API + DynamoDB + S3 (SAM)** · NextAuth(Credentials, JWT)

### 연구 지도 — 은선's research

메인 화면(`/`) 상단의 인터랙티브 마인드맵은 `src/lib/research-map.ts`의 데이터로 그려집니다.

- 중앙 허브 `AIoT` → 4개 축(`IoT` · `드론의 시대` · `AI 비서` · `헬스 케어`) → 8가지 → 21개 리프 노드, 보조 키워드 `공중 홀로그램 투영(Aerial Projection)`
- 노드에 마우스를 올리면 오른쪽 패널에 미리 보기가 열리고, 클릭하면 고정됩니다. 모바일에서는 하단 바텀시트로 열립니다.
- 축 필터 탭(전체 / IoT / 드론의 시대 / AI 비서 / 헬스 케어)으로 한 축에 집중할 수 있습니다.
- 점선 곡선 커넥터는 DOM에서 노드 위치를 측정해 그리는 SVG이며, 모든 도식은 외부 이미지·로고 없이 코드로만 그립니다.
- 문구·연결을 고치려면 `src/lib/research-map.ts`만 수정하면 되고, `npm test`가 원문 노드 누락·깨진 연결·외부 자산 참조를 검사합니다.

---

## 1. 구조

Next.js 앱을 **Lambda Web Adapter**로 Lambda 안에서 그대로 띄우고(standalone 서버), 앞에 HTTP API 하나만 둡니다.
데이터는 **DynamoDB 테이블 하나**(파티션 키 + 정렬 키 + 보조 인덱스 1개)에 모두 들어가고, 첨부 파일만 S3에 저장합니다.

```
                         ┌────────────────────────────────────────────┐
브라우저 ──HTTPS──▶ API Gateway (HTTP API)                         │
                     │  / 와 /{proxy+}  → WebFunction (Lambda)     │
                     └───────────────┬────────────────────────────┘
                                     │
                    ┌────────────────▼─────────────────┐
                    │ WebFunction (nodejs22.x, 1GB)    │
                    │  Lambda Web Adapter + run.sh     │
                    │  → node server.js (Next standalone)│
                    │  · SSR 페이지, API 라우트, NextAuth │
                    └───┬──────────────────────────┬───┘
                        │                          │
        ┌───────────────▼─────────┐   ┌────────────▼─────────────────────┐
        │ DynamoDB gomguknote-dev │   │ S3 (비공개 버킷)                  │
        │  pk/sk + gsi1 (On-Demand)│   │  썸네일·첨부 (presigned URL 로 읽기)│
        └─────────────────────────┘   └──────────────────────────────────┘
```

- 상시 서버·VPC·NAT·RDS가 없습니다. **요청이 없으면 비용이 0원**입니다.
- 관리자 계정은 DynamoDB의 `USER#<이메일>` 항목(bcrypt 해시)으로 저장됩니다. 비밀번호는 어디에도 평문으로 남지 않습니다.

---

## 2. 비용 (유휴 시 0원)

Vercel + Neon 조합 대신 AWS로 옮긴 이유는 **RDS(월 1.2~1.5만원)를 없애기 위해서**였습니다.
이 구성은 트래픽이 없을 때 과금되는 리소스가 없습니다.

| 리소스 | 과금 방식 | 이 앱 기준 |
|---|---|---|
| Lambda | 요청 수 + 실행 시간(GB-초) | 프리 티어(월 100만 요청·40만 GB-초) 안에서 0원 |
| API Gateway (HTTP API) | 백만 요청당 $1 | 개인 사용량은 월 수천 건 → 0원 수준 |
| DynamoDB (On-Demand) | 읽기/쓰기 요청 + 저장 용량 | 저장 25GB까지 무료, 요청은 월 수만 건이면 몇십 원 |
| S3 | 저장 용량 + 요청 | 첨부 몇 개면 0원 수준 (5GB 무료 12개월) |
| CloudWatch Logs | 로그 수집량 | 5GB/월 무료 |

> **유휴 비용: 0원.** (DynamoDB는 데이터 저장량만, Lambda·API Gateway는 요청이 있을 때만 과금)
> 비용이 신경 쓰이면 CloudWatch 로그 보존 기간을 줄이고(기본 무제한), `MemorySize`를 512MB로 낮추면 됩니다.

---

## 3. 배포 (내 PC에서 `sam build && sam deploy`)

### 준비물

| 도구 | 확인 명령 | 비고 |
|---|---|---|
| Node.js 20 이상 | `node -v` | `.nvmrc` 참고. 빌드는 로컬 Node로 합니다 |
| AWS SAM CLI | `sam --version` | [설치 안내](https://docs.aws.amazon.com/serverless-application-model/latest/developerguide/install-sam-cli.html) |
| `make` (GNU make) | `make -v` | `sam build`가 Makefile을 실행합니다 (아래 참고) |
| AWS 자격 증명 | `aws sts get-caller-identity` | 배포 권한(IAM·Lambda·S3·DynamoDB·CloudFormation) 필요 |
| Docker | — | **필요 없습니다.** `sam build`는 로컬 Node/npm으로 빌드합니다 |

> **Windows**: `make`가 기본으로 없습니다. `choco install make`(Chocolatey) 또는 WSL 안에서 실행하세요.
> `run.sh`는 LF 줄바꿈이어야 하므로 Windows에서 직접 편집하지 마세요(리포지토리 파일은 LF).

### 3-A. 빌드

```bash
npm ci                 # 의존성 설치 (처음 한 번)
sam build              # = make build-WebFunction → .next/standalone 을 .aws-sam/build/WebFunction 에 묶음
```

`sam build`가 하는 일 (`Makefile`):

1. `npm run build` — `next.config.mjs`의 `output: "standalone"` 설정으로 `.next/standalone` 생성
2. `.next/standalone` → `node_modules`까지 포함된 자체 실행 서버라 Lambda에 그대로 올릴 수 있음
3. `.next/static`, `public`(있으면), `run.sh`(실행 권한 755)를 함께 복사

### 3-B. 배포

```bash
sam deploy --guided
```

처음 한 번은 아래처럼 답합니다.

| 질문 | 값 |
|---|---|
| Stack Name | `gomguknote-dev` |
| AWS Region | `ap-northeast-2` (서울) |
| Parameter `Stage` | `dev` (그대로 Enter) |
| Parameter `NextAuthSecret` | `openssl rand -base64 32` 결과를 붙여넣기 (**필수**, 32자 이상) |
| Parameter `NextAuthUrl` | 그냥 Enter (비우면 API Gateway 주소를 자동 사용) |
| Parameter `WebAdapterLayerVersion` | 그대로 Enter (`30`) |
| Confirm changes before deploy | `Y` |
| Allow SAM CLI IAM role creation | `Y` |
| Save arguments to configuration file | `Y` |

> `samconfig.toml`에는 `NextAuthSecret`이 평문으로 저장됩니다. `.gitignore`에 들어 있으니 **커밋하지 마세요.**
> (리포지토리에는 `samconfig.toml.example`만 있습니다. `cp samconfig.toml.example samconfig.toml` 후 값을 채워도 됩니다.)

배포가 끝나면 Outputs에 주소가 나옵니다.

```
ApiUrl          https://abc123.execute-api.ap-northeast-2.amazonaws.com
TableName       gomguknote-dev
BucketName      gomguknote-dev-attachments-...
CreateAdminCommand  ADMIN_EMAIL=... TABLE_NAME=gomguknote-dev npm run admin:create
```

### 3-C. 관리자 계정 만들기 (배포 직후 1회)

```bash
ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='8자 이상 비밀번호' TABLE_NAME=gomguknote-dev npm run admin:create
```

- DynamoDB에 bcrypt 해시로 저장합니다. 비밀번호를 바꾸고 싶으면 같은 명령을 다시 실행하면 됩니다(같은 계정을 덮어씀).
- 로컬 AWS 설정(`aws configure`/SSO)을 그대로 사용합니다. 다른 프로필이면 `AWS_PROFILE=...`을 붙이세요.
- 샘플 프로젝트를 하나 넣고 싶으면 `SEED_SAMPLE_DATA=true`를 함께 지정합니다.

### 3-D. 배포 후 확인

- [ ] `<ApiUrl>/` 목록이 뜬다 (0개면 "아직 기록된 아이디어가 없어요")
- [ ] `<ApiUrl>/admin/login` 로그인 → `/admin` 진입
- [ ] 새 프로젝트 작성 → 상세 화면이 열린다
- [ ] 로그아웃 상태에서 `/admin` → 로그인 화면으로 튕긴다
- [ ] 파일 업로드(썸네일·첨부)가 된다 → S3에 저장되고 presigned URL로 보인다

### 3-E. 코드 수정 후 재배포 / 삭제

```bash
sam build && sam deploy          # 같은 스택에 반영
sam logs -n WebFunction --stack-name gomguknote-dev --tail   # 로그 보기
sam delete --stack-name gomguknote-dev                       # 스택 삭제
```

> 테이블과 버킷은 `DeletionPolicy: Retain`이라 **스택을 지워도 데이터는 남습니다**.
> 완전히 지우려면 `aws dynamodb delete-table --table-name gomguknote-dev` 와
> `aws s3 rm s3://<버킷> --recursive && aws s3 rb s3://<버킷>` 을 직접 실행하세요.

---

## 4. 로컬에서 실행

DynamoDB Local만 있으면 AWS 계정 없이도 돌릴 수 있습니다.

```bash
# 1) DynamoDB Local (Docker)
docker run --rm -p 8000:8000 amazon/dynamodb-local

# 2) 환경변수
cp .env.example .env          # 아래 값을 채운다
#   DYNAMODB_ENDPOINT=http://127.0.0.1:8000
#   AWS_ACCESS_KEY_ID=dummy / AWS_SECRET_ACCESS_KEY=dummy
#   NEXTAUTH_SECRET=$(openssl rand -base64 32)
#   NEXTAUTH_URL=http://localhost:3000

# 3) 테이블 + 관리자 계정
npm run db:create-table
ADMIN_EMAIL=me@example.com ADMIN_PASSWORD='password123' npm run admin:create

# 4) 개발 서버
npm run dev                   # http://localhost:3000
```

실제 AWS의 테이블에 붙어서 개발하려면 `.env`에서 `DYNAMODB_ENDPOINT`를 지우고 `TABLE_NAME`만 지정하면 됩니다.

### 자주 쓰는 명령

| 명령 | 설명 |
|---|---|
| `npm run dev` / `build` / `start` | 개발 / 프로덕션 빌드 / 실행 |
| `npm run lint` / `typecheck` / `test` | ESLint / 타입 검사 / 저장소·보안 테스트(29개) |
| `npm run db:create-table` | 테이블 + `gsi1` 생성 (이미 있으면 통과) |
| `npm run admin:create` | 관리자 계정 생성/비밀번호 변경 (+ 선택적 샘플 프로젝트) |
| `sam build` / `sam deploy` | Lambda 패키징 / 배포 |

---

## 5. 데이터 모델 (DynamoDB 단일 테이블)

테이블 `gomguknote-<Stage>`: 파티션 키 `pk`, 정렬 키 `sk`, 보조 인덱스 `gsi1` (`gsi1pk`, `gsi1sk`).

| 항목 | pk | sk | gsi1pk | gsi1sk |
|---|---|---|---|---|
| 프로젝트 | `PROJECT#<id>` | `META` | `PROJECT#LIST` | `<정렬순서>#<역시간>#<id>` |
| 프로젝트(휴지통) | `PROJECT#<id>` | `META` | `PROJECT#TRASH` | `<역시간>#<id>` |
| 요구사항 | `PROJECT#<id>` | `REQ#<id>` | — | — |
| 첨부 | `PROJECT#<id>` | `ATT#<id>` | — | — |
| 관리자 계정 | `USER#<email>` | `META` | — | — |

- 목록 화면은 `gsi1`을 한 방향으로만 읽습니다. **Scan을 쓰지 않습니다.**
- 정렬은 예전 Prisma 쿼리와 같습니다: `sortOrder` 오름차순 → `createdAt` 내림차순.
  DynamoDB 정렬 키는 문자열 비교라서, 순서는 고정폭 숫자로, 시각은 **뒤집은 타임스탬프**로 만들어 같은 방향으로 읽습니다.
  (같은 순서·같은 시각이어도 순서가 흔들리지 않도록 끝에 id를 붙입니다.)
- 소프트 삭제는 `deletedAt`을 쓰고 `gsi1pk`를 `PROJECT#TRASH`로 옮깁니다. 복원하면 `PROJECT#LIST`로 돌아옵니다.
- 완전 삭제는 프로젝트 파티션(`pk = PROJECT#<id>`)의 요구사항·첨부를 BatchWrite(25건 단위)로 지우고, 마지막에 프로젝트 항목을 지웁니다. S3 객체는 API 라우트가 함께 삭제합니다.
- 요구사항의 `draft`/`confirmed`는 저장소에서 필터합니다(공개 화면은 `confirmed`만).

---

## 6. 환경변수

| 변수 | 필수 | 어디에 | 설명 |
|---|---|---|---|
| `NEXTAUTH_SECRET` | ✅ | Lambda env / `.env` | 세션 JWT 서명 키. 없으면 로그인 세션이 유지되지 않음 |
| `NEXTAUTH_URL` | ✅(배포) | Lambda env / `.env` | 사이트 공개 주소. 템플릿은 비워 두면 API Gateway 주소를 자동 사용 |
| `TABLE_NAME` | ✅ | Lambda env / `.env` | DynamoDB 테이블 이름 (기본값 `gomguknote-dev`) |
| `AWS_REGION` | | 자동 | Lambda는 자동 설정, 로컬은 `ap-northeast-2` |
| `S3_BUCKET` | 선택 | Lambda env / `.env` | 비우면 **파일 업로드만 꺼지고** 나머지는 정상 (링크 첨부는 가능) |
| `DYNAMODB_ENDPOINT` | 선택 | `.env` | DynamoDB Local 주소 (예 `http://127.0.0.1:8000`) |
| `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` | 선택 | `.env` | 로컬에서만. Lambda는 실행 역할(IAM) 자격 증명을 자동 사용 |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | 선택 | 셸 | `npm run admin:create` 가 읽음 (Lambda에는 넣지 않음) |

---

## 7. 보안 — 공개 배포 전에 적용한 것

| 항목 | 내용 | 위치 |
|---|---|---|
| 로그인 브루트포스 방어 | 같은 **IP+이메일**로 10분에 5회 실패하면 10분 차단. 차단 시 "N분 후 다시 시도" 안내 | `src/lib/auth.ts`, `src/lib/rate-limit.ts` |
| 계정 존재 여부 숨김 | 없는 계정도 더미 bcrypt 해시와 비교 → 응답 시간으로 계정 유무를 알 수 없게 | `src/lib/auth.ts` |
| 내부 오류 비노출 | DynamoDB 장애 등은 `LOGIN_UNAVAILABLE`로만 응답하고 상세는 서버 로그에만 기록 | `src/lib/auth.ts`, `src/components/LoginForm.tsx` |
| 업로드 제한 | **최대 4MB**, 확장자 허용목록(pdf·png·jpg·webp·gif·txt·md·csv·pptx·docx·xlsx·hwp·hwpx·zip), 확장자-MIME 일치 검사, 본문 크기 선검사(413) | `src/lib/upload.ts`, `src/app/api/upload/route.ts` |
| 외부 링크 스킴 제한 | `http://`·`https://`만 허용(`javascript:`·`data:` 차단). 저장 시점(zod)과 렌더 시점 모두 검사 | `src/lib/url.ts`, `src/lib/validators.ts` |
| 외부 링크 렌더 | `target="_blank"` + `rel="noopener noreferrer"` | `src/components/AttachmentManager.tsx` |
| 초안 비공개 | **미확정(draft) 요구사항은 공개 상세 화면에 나오지 않음** (관리자만 "초안" 배지와 함께 표시) | `src/app/(public)/projects/[id]/page.tsx` |
| 삭제 첨부 비공개 | `deletedAt`이 있는 첨부는 공개/관리 화면 모두에서 제외 | 같은 파일, `src/app/api/projects/[id]/attachments/...` |
| 관리자 경로 이중 방어 | middleware(`/admin/:path*` 전체) + 관리자 레이아웃에서 세션 없으면 리다이렉트 | `src/middleware.ts`, `src/app/admin/layout.tsx` |
| 로그인 후 이동 경로 | `callbackUrl`은 사이트 내부 경로만 허용(오픈 리다이렉트 차단) | `src/app/(auth)/admin/login/page.tsx` |
| 응답 헤더 | `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `X-Powered-By` 제거 | `next.config.mjs` |
| 저장소 접근 권한 | Lambda 실행 역할만 테이블 CRUD·버킷 CRUD (템플릿의 `DynamoDBCrudPolicy`·`S3CrudPolicy`) | `template.yaml` |
| S3 비공개 | 퍼블릭 액세스 전면 차단 + AES256 기본 암호화, 읽기는 1시간짜리 presigned URL만 | `template.yaml`, `src/lib/s3.ts` |
| 잘못된 id 차단 | 경로 파라미터는 `[0-9a-zA-Z_-]{1,64}`만 허용 → 키 주입 방지 | `src/lib/db/keys.ts` |
| 빌드 검사 | 빌드 시 ESLint 검사 + 타입체크 통과 (`ignoreDuringBuilds: false`) | `next.config.mjs` |

### 남은 것 / 알아 둘 점

- **rate limit은 컨테이너 메모리 기반**이라 Lambda 인스턴스마다 따로 셉니다. 여러 컨테이너로 분산되면 제한이 느슨해지므로,
  강한 방어가 필요하면 DynamoDB나 Upstash Redis로 카운터를 옮기세요.
- **Next.js 14.2.35의 알려진 보안 공지**: `npm audit`에 Next 관련 다수(주로 DoS·이미지 최적화 계열)가 남아 있고,
  근본 해결은 Next 16으로의 메이저 업그레이드입니다. 이 앱은 `next/image`·Server Actions·rewrites를 쓰지 않아
  해당 기능을 통한 공격면은 없지만, 공개 트래픽이 늘면 업그레이드를 계획하세요.
- **첨부의 공개 범위**: 지금은 살아 있는 첨부가 모두 공개 화면에 보입니다. 내부 문서를 섞어 쓰려면 첨부에
  `isPublic` 같은 속성을 추가해 필터하는 작업이 필요합니다.
- 이 저장소는 **PUBLIC**입니다. 샘플 프로젝트는 회사 업무와 겹칠 수 있어 **기본 생성이 꺼져** 있습니다
  (`SEED_SAMPLE_DATA=true`로만 생성).
- 첨부 삭제 시 S3 객체도 바로 지웁니다(휴지통에서 프로젝트를 복원해도 파일은 돌아오지 않음). 의도된 동작입니다.

---

## 8. 문제 해결

| 증상 | 원인/해결 |
|---|---|
| `sam build` → `Path resolution for runtime: provided of binary: make was not successful` | `make`가 없음. macOS는 `xcode-select --install`, Windows는 `choco install make`, 또는 WSL |
| 배포 후 500, 로그에 `ResourceNotFoundException` | `TABLE_NAME`이 실제 테이블과 다름. Outputs의 `TableName` 확인 |
| 로그인은 되는데 새로고침하면 풀림 | `NEXTAUTH_SECRET` 미설정 또는 값이 바뀜(재배포 시 같은 값 유지) |
| 로그인 후 계속 로그인 화면으로 돌아옴 | `NEXTAUTH_URL`이 실제 접속 주소와 다름. 커스텀 도메인을 붙였다면 `NextAuthUrl` 파라미터를 그 주소로 바꿔 재배포 |
| `/admin/login`에서 "지금은 로그인할 수 없습니다" | DynamoDB 접근 실패. CloudWatch 로그의 `[auth] 사용자 조회 실패` 확인 |
| 관리자 로그인이 계속 실패 | `npm run admin:create` 를 실행했는지, `TABLE_NAME`이 같은지 확인 |
| 첫 요청이 10초 넘게 걸림 | 콜드 스타트(Next 서버 부팅 + SDK 초기화). 두 번째부터는 빠름. 신경 쓰이면 Provisioned Concurrency(비용 발생) |
| 업로드가 413/415 | 4MB·허용 확장자 제한 (의도된 동작) |
| 파일 업로드 버튼이 안 보임 | `S3_BUCKET` 미설정 (의도된 동작) |
| `413 Request Entity Too Large` (업로드) | Lambda 요청 상한 6MB(base64 로 약 1.33배 커짐). 4MB 제한이라 보통은 걸리지 않음 |

---

## 9. Vercel + PostgreSQL에서 무엇이 바뀌었나

| 이전 | 지금 |
|---|---|
| Prisma 5 + PostgreSQL(Neon/Supabase), 마이그레이션 파일·`prisma generate` | `@aws-sdk/lib-dynamodb` 기반 저장소 계층(`src/lib/db/`), 테이블은 SAM이 생성 |
| `vercel-build`(마이그레이션 + 시드 + 빌드) | `sam build`(Next standalone 패키징) + `npm run admin:create`(1회) |
| Vercel 서버리스 함수 | Lambda + HTTP API (Lambda Web Adapter) |
| 환경변수로 DB 접속 정보 | `TABLE_NAME` + 실행 역할 IAM, S3 버킷도 스택이 함께 생성 |
| `npm run db:seed` | `npm run admin:create` |

기존 Prisma 모델 4개는 다음 레코드로 대응됩니다: `User` → `USER#<email>`, `Project` → `PROJECT#<id>`,
`Requirement` → `PROJECT#<id>` + `REQ#<id>`, `Attachment` → `PROJECT#<id>` + `ATT#<id>` (`src/lib/models.ts`).

---

## 10. 다음에 하면 좋은 것

- 6단계 중 설계·실험 섹션(03·04) 화면 추가 — 지금은 요구사항(01)·첨부(02)만 렌더
- 본문 마크다운/리치텍스트, 단계 필터·검색·태그 (검색은 `gsi1`에 태그 키를 추가하면 Scan 없이 가능)
- 커스텀 도메인(ACM + API Gateway 도메인) 연결 후 `NextAuthUrl` 갱신
- 관리자 계정 2단계 인증, rate limit을 DynamoDB 기반으로
- Next.js 16 / React 19 업그레이드 (보안 공지 정리)
