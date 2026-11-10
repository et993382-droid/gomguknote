import Link from "next/link";
import { getAdminSession } from "@/lib/auth";
import { SignOutButton } from "./SignOutButton";

export async function Header() {
  const session = await getAdminSession();
  return (
    <header className="border-b border-gomguk-200 bg-gomguk-50/80 backdrop-blur sticky top-0 z-10">
      <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <span className="text-2xl">🍲</span>
          <span className="font-bold text-lg">곰국노트</span>
        </Link>
        <nav className="flex items-center gap-4 text-sm">
          <Link href="/" className="hover:underline">
            홈
          </Link>
          {session ? (
            <>
              <Link href="/admin" className="hover:underline">
                관리자
              </Link>
              <SignOutButton />
            </>
          ) : (
            <Link href="/admin/login" className="hover:underline">
              로그인
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
