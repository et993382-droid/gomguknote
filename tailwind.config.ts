import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        // 기존 브랜드 토큰(관리자 화면 호환용으로 유지)
        gomguk: {
          50: "#fdf8f3",
          100: "#f7ecdd",
          200: "#ecd0b0",
          300: "#dfb07f",
          400: "#d08f4d",
          500: "#bd7034",
          600: "#9d5728",
          700: "#7e4423",
          800: "#673821",
          900: "#553020",
        },
        // 웜 페이퍼/잉크 — 연구 노트 에디토리얼 기본 토큰
        paper: {
          50: "#fcf9f4",
          100: "#f7f1e8",
          200: "#f0e7da",
          300: "#e5d8c6",
          400: "#d7c5ae",
        },
        ink: {
          900: "#241c16",
          800: "#33281f",
          700: "#4a3b2f",
          600: "#63503f",
          500: "#7c6754",
          400: "#9c8874",
          300: "#b8a694",
        },
        line: "#e8ddcf",
        // 원본 마인드맵 팔레트 — 코랄(AIoT)·소프트 블루(IoT/AI 비서)·웜 앰버(드론/헬스 케어)
        coral: {
          50: "#fef2ef",
          100: "#fbe1db",
          200: "#f6c3b8",
          300: "#ef9f8f",
          400: "#e77d69",
          500: "#de634d",
          600: "#c74e3a",
          700: "#a53d2e",
        },
        mist: {
          50: "#f2f5fd",
          100: "#e4eafb",
          200: "#cad5f5",
          300: "#a7b8ec",
          400: "#8296df",
          500: "#6478cf",
          600: "#4f60b3",
          700: "#3f4d90",
        },
        honey: {
          50: "#fef6ea",
          100: "#fcead3",
          200: "#f7d3a8",
          300: "#efb677",
          400: "#e39748",
          500: "#cf7b2c",
          600: "#b06221",
          700: "#8d4d1d",
        },
      },
      fontFamily: {
        sans: [
          '"Pretendard Variable"',
          "Pretendard",
          "system-ui",
          "-apple-system",
          '"Apple SD Gothic Neo"',
          '"Malgun Gothic"',
          '"Noto Sans KR"',
          '"Noto Sans CJK KR"',
          "sans-serif",
        ],
        mono: [
          '"JetBrains Mono"',
          '"SFMono-Regular"',
          "ui-monospace",
          "Menlo",
          "Consolas",
          '"Noto Sans Mono CJK KR"',
          "monospace",
        ],
      },
      boxShadow: {
        card: "0 1px 2px rgba(74, 54, 36, 0.04), 0 10px 28px -18px rgba(74, 54, 36, 0.22)",
        cardHover: "0 22px 44px -22px rgba(120, 70, 40, 0.38)",
        hub: "0 20px 44px -18px rgba(222, 99, 77, 0.65)",
      },
      keyframes: {
        floaty: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-4px)" },
        },
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "sheet-up": {
          "0%": { opacity: "0", transform: "translateY(24px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "pulse-ring": {
          "0%, 100%": { opacity: "0.55", transform: "scale(1)" },
          "50%": { opacity: "0.9", transform: "scale(1.06)" },
        },
        "spin-slow": {
          to: { transform: "rotate(360deg)" },
        },
      },
      animation: {
        floaty: "floaty 5.5s ease-in-out infinite",
        "fade-up": "fade-up 0.5s cubic-bezier(0.22, 1, 0.36, 1) both",
        "sheet-up": "sheet-up 0.28s cubic-bezier(0.22, 1, 0.36, 1) both",
        "pulse-ring": "pulse-ring 4.5s ease-in-out infinite",
        "spin-slow": "spin-slow 40s linear infinite",
      },
    },
  },
  plugins: [],
};

export default config;
