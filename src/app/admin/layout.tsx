import { redirect } from "next/navigation";
import Link from "next/link";
import { getAdminSession } from "@/lib/auth";
import { SignOutButton } from "@/components/SignOutButton";
import { GomgukMark } from "@/components/GomgukMark";

export const dynamic = "force-dynamic";
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getAdminSession();

  // middleware가 1차로 막지만, 경로 매칭이 어긋나도 여기서 다시 막는다 (이중 방어)
  if (!session) redirect("/admin/login");

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-line/80 bg-paper-50/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-1 sm:gap-2">
            <Link href="/admin" className="flex items-center gap-2 pr-2">
              <GomgukMark className="h-8 w-8" gradientId="gomguk-admin-gradient" />
              <span className="text-[15px] font-extrabold tracking-tight text-ink-900">관리자</span>
            </Link>
            <Link
              href="/"
              className="rounded-full px-3 py-1.5 text-[13px] font-medium text-ink-500 transition-colors hover:bg-white/80 hover:text-ink-900"
            >
              사이트 보기
            </Link>
            <Link
              href="/admin/trash"
              className="rounded-full px-3 py-1.5 text-[13px] font-medium text-ink-500 transition-colors hover:bg-white/80 hover:text-ink-900"
            >
              휴지통
            </Link>
          </div>
          <SignOutButton />
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
