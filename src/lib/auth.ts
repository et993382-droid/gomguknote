import { NextAuthOptions, getServerSession } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { compare } from "bcryptjs";
import type { UserRole } from "@prisma/client";
import { prisma } from "./prisma";
import { checkRateLimit, recordFailure, resetRateLimit } from "./rate-limit";

// 로그인 브루트포스 방어: 같은 IP+이메일 조합으로 10분에 5번 실패하면 10분 차단
const LOGIN_RATE_LIMIT = {
  limit: 5,
  windowMs: 10 * 60 * 1000,
  blockMs: 10 * 60 * 1000,
};

// 클라이언트(LoginForm)가 이 코드를 보고 안내 문구를 바꾼다.
export const LOGIN_RATE_LIMITED = "LOGIN_RATE_LIMITED";
// DB 장애 같은 내부 사정은 화면에 그대로 보내지 않는다
export const LOGIN_UNAVAILABLE = "LOGIN_UNAVAILABLE";

// 계정이 없어도 bcrypt 비교 시간이 같도록 쓰는 더미 해시 (계정 존재 여부 노출 방지)
const DUMMY_HASH =
  "$2a$10$cLKk4wfwN3hec2YSO9FqNO.WqONl.ZlTHMv.i9rda2tTdUusFGvjS";

// Vercel: x-forwarded-for, 그 외: x-real-ip. 헤더를 못 읽으면 "unknown"으로 묶는다.
function clientIp(headers: unknown): string {
  const get = (name: string): string | null => {
    if (!headers) return null;
    if (typeof (headers as Headers).get === "function") {
      return (headers as Headers).get(name);
    }
    const record = headers as Record<string, string | string[] | undefined>;
    const value = record[name] ?? record[name.toLowerCase()];
    if (Array.isArray(value)) return value[0] ?? null;
    return value ?? null;
  };

  const forwarded = get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim();
  return get("x-real-ip")?.trim() || "unknown";
}

// 관리자 로그인에만 사용: 이메일/비밀번호 (bcrypt 검증)
export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt" },
  pages: { signIn: "/admin/login" },
  providers: [
    CredentialsProvider({
      name: "Admin",
      credentials: {
        email: { label: "이메일", type: "email" },
        password: { label: "비밀번호", type: "password" },
      },
      async authorize(credentials, req) {
        const email = credentials?.email?.trim().toLowerCase();
        const password = credentials?.password ?? "";
        if (!email || !password) return null;

        const ip = clientIp((req as { headers?: unknown } | undefined)?.headers);
        const rateKey = `login:${ip}:${email}`;

        // 시도 전에 차단 상태인지 먼저 확인 (DB 조회·bcrypt 전에 끝낸다)
        const gate = checkRateLimit(rateKey, LOGIN_RATE_LIMIT);
        if (!gate.allowed) {
          const minutes = Math.max(1, Math.ceil(gate.retryAfterMs / 60000));
          // NextAuth가 이 메시지를 /error?error=... 로 돌려주고 클라이언트가 읽는다
          throw new Error(`${LOGIN_RATE_LIMITED}:${minutes}`);
        }

        const user = await prisma.user
          .findUnique({ where: { email } })
          .catch((error: unknown) => {
            // Prisma 오류 메시지(환경변수·스키마 정보)를 클라이언트에 노출하지 않는다
            console.error("[auth] 사용자 조회 실패", error);
            throw new Error(LOGIN_UNAVAILABLE);
          });
        const ok = await compare(password, user?.passwordHash ?? DUMMY_HASH);

        if (!user || !ok) {
          recordFailure(rateKey, LOGIN_RATE_LIMIT);
          return null;
        }

        resetRateLimit(rateKey);
        return {
          id: user.id,
          email: user.email,
          name: user.name ?? undefined,
          role: user.role as UserRole,
        } as unknown as { id: string; email: string; name?: string; role: UserRole };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        const u = user as { id?: string; role?: UserRole };
        // 토큰에 id/role 추가 (세션에서 사용)
        (token as Record<string, unknown>).id = u.id;
        (token as Record<string, unknown>).role = u.role;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        const u = session.user as { id: string; role: UserRole };
        const t = token as Record<string, unknown>;
        u.id = t.id as string;
        u.role = t.role as UserRole;
      }
      return session;
    },
  },
};

// 관리자 세션만 반환 (공개 읽기 페이지에서는 호출하지 않음)
export async function getAdminSession() {
  const session = await getServerSession(authOptions);
  const role = (session?.user as { role?: string } | undefined)?.role;
  if (!session || role !== "admin") return null;
  return session;
}
