import Link from "next/link";
import { getAdminSession } from "@/lib/auth";
import { SignOutButton } from "./SignOutButton";
import { GomgukMark } from "./GomgukMark";

export async function Header() {
  const session = await getAdminSession();
  const navLink =
    "rounded-full px-3 py-1.5 text-[13px] font-medium text-ink-500 transition-colors hover:bg-white/80 hover:text-ink-900";

  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-paper-50/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" className="group flex items-center gap-2.5" aria-label="곰국노트 홈">
          <GomgukMark className="h-9 w-9 transition-transform duration-200 group-hover:-rotate-3" />
          <span className="flex flex-col leading-none">
            <span className="text-[17px] font-extrabold tracking-tight text-ink-900">곰국노트</span>
            <span className="mt-1 text-[9px] font-semibold uppercase tracking-[0.22em] text-ink-400">
              R&amp;D Research Note
            </span>
          </span>
        </Link>

        <nav className="flex items-center gap-0.5 sm:gap-1">
          <a href="/#research-map" className={`${navLink} hidden sm:inline-flex`}>
            연구 지도
          </a>
          <a href="/#notes" className={navLink}>
            기록 노트
          </a>
          {session ? (
            <>
              <Link
                href="/admin"
                className="rounded-full border border-line bg-white/80 px-3 py-1.5 text-[13px] font-semibold text-ink-700 transition-colors hover:border-ink-300 hover:bg-white"
              >
                관리자
              </Link>
              <SignOutButton />
            </>
          ) : (
            <Link
              href="/admin/login"
              className="ml-1 rounded-full border border-ink-900 bg-ink-900 px-3.5 py-1.5 text-[13px] font-semibold text-paper-50 transition-colors hover:bg-ink-800"
            >
              로그인
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
