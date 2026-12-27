import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "곰국노트 — 끓일수록 깊어지는 아이디어 기록장",
  description:
    "은선의 AIoT 연구 지도(은선's research)와 6단계 R&D 기록을 담은 개인 아카이브",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <head>
        {/* Pretendard Variable — 웹폰트가 막혀도 시스템 한글 폰트로 자연스럽게 대체된다 */}
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body className="min-h-screen bg-paper-50 font-sans text-ink-900 antialiased">
        {children}
      </body>
    </html>
  );
}
