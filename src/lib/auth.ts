import { NextAuthOptions, getServerSession } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { compare } from "bcryptjs";
import type { UserRole } from "@prisma/client";
import { prisma } from "./prisma";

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
      async authorize(credentials) {
        const email = credentials?.email?.trim().toLowerCase();
        const password = credentials?.password ?? "";
        if (!email || !password) return null;
        const user = await prisma.user.findUnique({ where: { email } });
        if (!user) return null;
        const ok = await compare(password, user.passwordHash);
        if (!ok) return null;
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
