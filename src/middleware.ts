import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

// /admin/* 보호 (login 페이지 제외) — Edge 런타임에서 실행되므로 Prisma 미사용
export async function middleware(req: NextRequest) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  if (!token) {
    const url = new URL("/admin/login", req.url);
    url.searchParams.set(
      "callbackUrl",
      req.nextUrl.pathname + req.nextUrl.search,
    );
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  // /admin/login 은 공개, 나머지 /admin/* 보호
  matcher: ["/admin/((?!login).*)"],
};
