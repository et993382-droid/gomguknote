import { Header } from "@/components/Header";

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Header />
      <main className="max-w-6xl mx-auto px-4 py-8">{children}</main>
      <footer className="max-w-6xl mx-auto px-4 py-10 text-center text-sm text-gomguk-600">
        곰국노트 · 끓일수록 깊어지는 아이디어 기록장
      </footer>
    </>
  );
}
