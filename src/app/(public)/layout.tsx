import { Header } from "@/components/Header";
import { GomgukMark } from "@/components/GomgukMark";

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-12 pt-6 sm:px-6 sm:pt-8">
        {children}
      </main>
      <footer className="border-t border-line bg-paper-100/60">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-9 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-2.5">
            <GomgukMark className="h-8 w-8" gradientId="gomguk-footer-gradient" />
            <div>
              <p className="text-sm font-bold tracking-tight text-ink-800">곰국노트</p>
              <p className="text-xs text-ink-400">끓일수록 깊어지는 아이디어 기록장</p>
            </div>
          </div>
          <p className="text-xs leading-relaxed text-ink-400">
            AIoT 연구 지도 <span className="text-ink-300">·</span> 은선&apos;s research{" "}
            <span className="text-ink-300">·</span> © 2026 곰국노트
          </p>
        </div>
      </footer>
    </div>
  );
}
