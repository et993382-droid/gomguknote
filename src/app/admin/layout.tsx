import { redirect } from "next/navigation";
import Link from "next/link";
import { getAdminSession } from "@/lib/auth";
import { SignOutButton } from "@/components/SignOutButton";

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
    <div className="min-h-screen">
      <header className="border-b border-gomguk-200 bg-white">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/admin" className="font-bold">
              🍲 관리자
            </Link>
            <Link href="/" className="text-sm text-gomguk-600 hover:underline">
              사이트 보기
            </Link>
            <Link
              href="/admin/trash"
              className="text-sm text-gomguk-600 hover:underline"
            >
              휴지통
            </Link>
          </div>
          <SignOutButton />
        </div>
      </header>
      <main className="max-w-6xl mx-auto px-4 py-8">{children}</main>
    </div>
  );
}
