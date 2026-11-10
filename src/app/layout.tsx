import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "곰국노트 — 끓일수록 깊어지는 아이디어 기록장",
  description: "R&D 아이디어와 요구사항 명세를 기록하고 관리하는 개인 아카이브",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <body className="min-h-screen bg-gomguk-50 text-gomguk-900 font-sans antialiased">
        {children}
      </body>
    </html>
  );
}
